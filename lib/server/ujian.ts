/** Sisi server dari ujian peserta. Kunci jawaban tidak pernah keluar dari sini sebelum waktunya. */
import { createHash } from 'node:crypto';
import type postgres from 'postgres';
import { startAttempt } from '@/lib/attempt';
import { allQuestions, totalMinutes } from '@/lib/exam';
import { Rejected, type ClaimReply, type MoveReply, type Seat, type StartReply, type SyncReply } from '@/lib/exam-client';
import { toPaper } from '@/lib/paper';
import { reportOf, type Report } from '@/lib/scoring';
import { cleanToken, findSeat } from '@/lib/session';
import { progressOf, receive, scoredAnswers, type Stored } from '@/lib/sync';
import type { Attempt, Exam, ExamSession, Participant } from '@/lib/types';
import { db } from './db';

const MINUTE = 60_000;

export interface AttemptRow {
  id: string;
  session_id: string;
  number: string;
  name: string;
  device_hash: string;
  progress: Stored | null;
  extra: number[];
  round: number;
  late_rejected: boolean | null;
  move_hash: string | null;
  last_seen_at: Date;
}

interface SessionRow extends Omit<ExamSession, 'opensAt' | 'closesAt'> {
  opens_at: Date;
  closes_at: Date;
}

export const hash = (key: string) => createHash('sha256').update(key).digest('hex');
const numberKey = (number: string) => number.trim().toLowerCase();
export const asJson = (value: unknown) => value as postgres.JSONValue;
export const text = (value: unknown, max = 100) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

function deviceKey(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{64}$/.test(value)) throw new Rejected(401, 'Gawai ini tidak dikenali.');
  return hash(value);
}

// Soal sesi tidak pernah berubah setelah dibuat, jadi aman disimpan di memori. Tanpa ini,
// setiap jawaban peserta memaksa server membaca ulang seluruh soal dan gambarnya.
const sessions = new Map<string, { session: ExamSession; until: number }>();
const MAX_CACHED = 20;
// Jadwalnya bisa berubah lewat salinan server lain, misalnya di Vercel. Jadi jangan disimpan lama.
const CACHE_MS = 30_000;
/** Panggil setelah jadwal sesi diubah atau sesinya dihapus. */
export const forgetSession = (id: string) => void sessions.delete(id);

function remember({ opens_at, closes_at, ...row }: SessionRow): ExamSession {
  const session = { ...row, opensAt: opens_at.getTime(), closesAt: closes_at.getTime() };
  if (sessions.size >= MAX_CACHED) sessions.delete(sessions.keys().next().value!);
  sessions.set(session.id, { session, until: Date.now() + CACHE_MS });
  return session;
}

export async function sessionById(id: string): Promise<ExamSession> {
  const cached = sessions.get(id);
  if (cached && cached.until > Date.now()) return cached.session;
  const sql = await db();
  const [row] = await sql<SessionRow[]>`select id, token, name, exam, roster, opens_at, closes_at from sessions where id = ${id}`;
  if (!row) forgetSession(id);
  if (!row) throw new Rejected(404, 'Sesi ini sudah tidak ada.');
  return remember(row);
}

async function seatFor(rawToken: unknown, rawNumber: unknown): Promise<{ session: ExamSession; participant: Participant; existing?: AttemptRow }> {
  const sql = await db();
  const token = cleanToken(text(rawToken));
  const rows = await sql<{ id: string }[]>`select id from sessions where token = ${token}`;
  const candidates = await Promise.all(rows.map((row) => sessionById(row.id)));
  const attemptFor = async (session: ExamSession, participant: Participant) => {
    const [row] = await sql<AttemptRow[]>`
      select * from attempts where session_id = ${session.id} and number_key = ${numberKey(participant.number)}`;
    return row as AttemptRow | undefined;
  };
  const now = Date.now();
  const found = findSeat(candidates, token, text(rawNumber), now);
  if (found.ok) return { ...found, existing: await attemptFor(found.session, found.participant) };

  // Token hanya mengatur kapan boleh mulai. Yang sudah mulai tetap boleh kembali setelah token berakhir.
  for (const session of candidates.filter((s) => s.closesAt <= now)) {
    const past = findSeat([session], token, text(rawNumber), session.closesAt - 1);
    const existing = past.ok ? await attemptFor(session, past.participant) : undefined;
    if (past.ok && existing?.progress) return { ...past, existing };
  }
  throw new Rejected(404, found.reason);
}

function assertSameDevice(existing: AttemptRow | undefined, device: string | null) {
  if (existing && existing.device_hash !== device)
    throw new Rejected(409, 'Nomor ini sudah dipakai di gawai atau browser lain.');
}

type Body = Record<string, unknown>;

/** Periksa nomor dan token tanpa mengunci apa pun, supaya salah ketik nomor tidak merugikan peserta lain. */
export async function masuk({ token, number, key }: Body): Promise<Seat> {
  const { session, participant, existing } = await seatFor(token, number);
  assertSameDevice(existing, typeof key === 'string' ? hash(key) : null);
  return {
    participant,
    sessionName: session.name,
    examTitle: session.exam.title,
    questionCount: allQuestions(session.exam).length,
    minutes: totalMinutes(session.exam),
    hasRoster: session.roster.length > 0,
    resuming: Boolean(existing?.progress),
  };
}

/** Kunci nomor ke gawai ini dan kirim naskahnya. Waktu belum berjalan. */
export async function siapkan({ token, number, key }: Body): Promise<ClaimReply> {
  const device = deviceKey(key);
  const sql = await db();
  const known = await attemptOf(device);
  if (known) return claimReply(await sessionById(known.session_id));

  const { session, participant, existing } = await seatFor(token, number);
  assertSameDevice(existing, device);
  // Dua gawai bisa datang bersamaan. Yang kedua tidak menyisipkan baris, lalu ditolak di bawah.
  await sql`
    insert into attempts (session_id, number, number_key, name, device_hash)
    values (${session.id}, ${participant.number}, ${numberKey(participant.number)}, ${participant.name}, ${device})
    on conflict do nothing`;
  if (!(await attemptOf(device))) assertSameDevice({ device_hash: '' } as AttemptRow, device);
  return claimReply(session);
}

const claimReply = (session: ExamSession): ClaimReply => ({ sessionName: session.name, paper: toPaper(session.exam) });

async function attemptOf(device: string): Promise<AttemptRow | undefined> {
  const sql = await db();
  const [row] = await sql<AttemptRow[]>`select * from attempts where device_hash = ${device}`;
  return row;
}

/** Minta pindah gawai. Baru berlaku setelah pengawas mengizinkan. */
export async function pindah({ token, number, key }: Body): Promise<MoveReply> {
  const device = deviceKey(key);
  const { existing } = await seatFor(token, number);
  if (!existing) throw new Rejected(404, 'Nomor ini belum dipakai. Masuk seperti biasa.');
  const sql = await db();
  if (existing.device_hash !== device) await sql`update attempts set move_hash = ${device} where id = ${existing.id}`;
  return { code: moveCode(device) };
}

export const moveCode = (device: string) => String(parseInt(device.slice(0, 8), 16) % 1000).padStart(3, '0');

export function toAttempt(row: AttemptRow, progress: Stored): Attempt {
  return {
    ...progressOf(progress),
    sessionId: row.session_id,
    participant: { number: row.number, name: row.name },
    seed: progress.seed,
    startedAt: progress.startedAt,
    extraMinutes: row.extra[progress.sectionIndex] ?? 0,
    lastSeenAt: row.last_seen_at.getTime(),
  };
}

/** Jalankan waktu. Aman dipanggil berulang: waktu mulai yang pertama yang berlaku. */
export async function mulai({ key }: Body): Promise<StartReply> {
  const device = deviceKey(key);
  const sql = await db();
  const claimed = await attemptOf(device);
  if (!claimed) throw new Rejected(401, 'Gawai ini tidak dikenali.');
  const session = await sessionById(claimed.session_id);
  const participant = { number: claimed.number, name: claimed.name };
  const fresh = startAttempt(session, participant, Date.now(), Math.floor(Math.random() * 2 ** 31));
  const initial: Stored = { ...progressOf(fresh), seed: fresh.seed, startedAt: fresh.startedAt, rev: 0, late: {} };
  const [row] = await sql<AttemptRow[]>`
    update attempts set progress = coalesce(progress, ${sql.json(asJson(initial))}), last_seen_at = now()
    where id = ${claimed.id} returning *`;
  const progress = row.progress!;
  return { attempt: toAttempt(row, progress), extra: row.extra, rev: progress.rev, round: row.round, now: Date.now() };
}

/** Terima kemajuan peserta. Tanpa `progress`, ini hanya kabar bahwa gawainya masih tersambung. */
export async function kirim({ key, rev, progress, round, ranOut }: Body): Promise<SyncReply> {
  const device = deviceKey(key);
  const sql = await db();
  if (typeof rev !== 'number' || !Number.isSafeInteger(rev)) throw new Rejected(400, 'Kiriman tidak dikenali.');

  return sql.begin(async (tx) => {
    const [row] = await tx<AttemptRow[]>`
      update attempts set last_seen_at = now() where device_hash = ${device} and progress is not null returning *`;
    if (!row) throw new Rejected(401, 'Gawai ini tidak dikenali.');
    const stored = row.progress!;
    const now = Date.now();
    const known = typeof round === 'number' ? round : 0;
    let next = { stored, round: row.round };
    if (progress !== undefined && rev > stored.rev) {
      const { exam } = await sessionById(row.session_id);
      next = receive(stored, row.round, { rev, round: known, progress, ranOut: ranOut === true }, exam, row.extra, now);
      if (next.stored !== stored) await tx`update attempts set progress = ${tx.json(asJson(next.stored))}, round = ${next.round} where id = ${row.id}`;
    }
    return {
      // Setelah selesai, kiriman baru diabaikan tetapi tetap dijawab "sudah" agar gawai berhenti mencoba.
      rev: Math.max(rev, next.stored.rev),
      extra: row.extra,
      round: next.round,
      now,
      attempt: known < next.round ? toAttempt(row, next.stored) : undefined,
    };
  });
}

export interface Result {
  report: Report;
  /** Kunci dan pembahasan, hanya setelah tidak ada lagi peserta yang bisa memanfaatkannya. */
  review: Exam | null;
}

export async function hasil({ key }: Body): Promise<Result> {
  const sql = await db();
  const row = await attemptOf(deviceKey(key));
  if (!row?.progress) throw new Rejected(401, 'Gawai ini tidak dikenali.');
  if (row.progress.finishedAt === null) throw new Rejected(409, 'Ujian ini belum selesai.');
  const session = await sessionById(row.session_id);
  const [{ busy }] = await sql<{ busy: boolean }[]>`
    select exists (
      select 1 from attempts where session_id = ${session.id} and progress->>'finishedAt' is null
      and created_at > ${new Date(Date.now() - (totalMinutes(session.exam) + 60) * MINUTE)}
    ) as busy`;
  const safe = session.exam.showReview && Date.now() >= session.closesAt && !busy;
  return { report: reportOf(session.exam, scoredAnswers(row.progress, row.late_rejected)), review: safe ? session.exam : null };
}

export async function createSession(session: ExamSession, createdBy: string | null = null): Promise<void> {
  const sql = await db();
  await sql`
    insert into sessions (id, token, name, exam, exam_title, roster, opens_at, closes_at, created_by)
    values (${session.id}, ${session.token}, ${session.name}, ${sql.json(asJson(session.exam))}, ${session.exam.title}, ${sql.json(asJson(session.roster))},
            ${new Date(session.opensAt)}, ${new Date(session.closesAt)}, ${createdBy})`;
}
