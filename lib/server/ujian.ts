/** Sisi server dari ujian peserta. Kunci jawaban tidak pernah keluar dari sini sebelum waktunya. */
import { createHash } from 'node:crypto';
import type postgres from 'postgres';
import { startAttempt } from '@/lib/attempt';
import { allQuestions, totalMinutes } from '@/lib/exam';
import { Rejected, type ClaimReply, type Seat, type StartReply, type SyncReply } from '@/lib/exam-client';
import { toPaper } from '@/lib/paper';
import { reportOf, type Report } from '@/lib/scoring';
import { cleanToken, findSeat } from '@/lib/session';
import { mergeProgress, progressOf, type Stored } from '@/lib/sync';
import type { Attempt, Exam, ExamSession, Participant } from '@/lib/types';
import { db } from './db';

const MINUTE = 60_000;

interface AttemptRow {
  id: string;
  session_id: string;
  number: string;
  name: string;
  device_hash: string;
  progress: Stored | null;
  extra: number[];
}

interface SessionRow extends Omit<ExamSession, 'opensAt' | 'closesAt'> {
  opens_at: Date;
  closes_at: Date;
}

const hash = (key: string) => createHash('sha256').update(key).digest('hex');
const numberKey = (number: string) => number.trim().toLowerCase();
const asJson = (value: unknown) => value as postgres.JSONValue;
const text = (value: unknown, max = 100) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

function deviceKey(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{64}$/.test(value)) throw new Rejected(401, 'Gawai ini tidak dikenali.');
  return hash(value);
}

// Isi sesi tidak pernah berubah setelah dibuat, jadi aman disimpan di memori. Tanpa ini,
// setiap jawaban peserta memaksa server membaca ulang seluruh soal dan gambarnya.
const sessions = new Map<string, ExamSession>();
const MAX_CACHED = 20;

function remember({ opens_at, closes_at, ...row }: SessionRow): ExamSession {
  const session = { ...row, opensAt: opens_at.getTime(), closesAt: closes_at.getTime() };
  if (sessions.size >= MAX_CACHED) sessions.delete(sessions.keys().next().value!);
  sessions.set(session.id, session);
  return session;
}

async function sessionById(id: string): Promise<ExamSession> {
  const cached = sessions.get(id);
  if (cached) return cached;
  const sql = await db();
  const [row] = await sql<SessionRow[]>`select id, token, name, exam, roster, opens_at, closes_at from sessions where id = ${id}`;
  return remember(row);
}

async function seatFor(rawToken: unknown, rawNumber: unknown): Promise<{ session: ExamSession; participant: Participant; existing?: AttemptRow }> {
  const sql = await db();
  const token = cleanToken(text(rawToken));
  const rows = await sql<{ id: string }[]>`select id from sessions where token = ${token}`;
  const found = findSeat(await Promise.all(rows.map((row) => sessionById(row.id))), token, text(rawNumber), Date.now());
  if (!found.ok) throw new Rejected(404, found.reason);
  const [existing] = await sql<AttemptRow[]>`
    select * from attempts where session_id = ${found.session.id} and number_key = ${numberKey(found.participant.number)}`;
  return { ...found, existing };
}

function assertSameDevice(existing: AttemptRow | undefined, device: string | null) {
  if (existing && existing.device_hash !== device)
    throw new Rejected(409, 'Nomor ini sudah dipakai di gawai atau browser lain. Pakai gawai yang tadi, atau hubungi pengawas.');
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

function toAttempt(row: AttemptRow, progress: Stored): Attempt {
  return {
    ...progressOf(progress),
    sessionId: row.session_id,
    participant: { number: row.number, name: row.name },
    seed: progress.seed,
    startedAt: progress.startedAt,
    extraMinutes: row.extra[progress.sectionIndex] ?? 0,
    lastSeenAt: Date.now(),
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
  const initial: Stored = { ...progressOf(fresh), seed: fresh.seed, startedAt: fresh.startedAt, rev: 0, late: [] };
  const [row] = await sql<AttemptRow[]>`
    update attempts set progress = coalesce(progress, ${sql.json(asJson(initial))}), last_seen_at = now()
    where id = ${claimed.id} returning *`;
  const progress = row.progress!;
  return { attempt: toAttempt(row, progress), extra: row.extra, rev: progress.rev, now: Date.now() };
}

/** Terima kemajuan peserta. Tanpa `progress`, ini hanya kabar bahwa gawainya masih tersambung. */
export async function kirim({ key, rev, progress }: Body): Promise<SyncReply> {
  const device = deviceKey(key);
  const sql = await db();
  if (typeof rev !== 'number' || !Number.isSafeInteger(rev)) throw new Rejected(400, 'Kiriman tidak dikenali.');

  return sql.begin(async (tx) => {
    const [row] = await tx<AttemptRow[]>`
      update attempts set last_seen_at = now() where device_hash = ${device} and progress is not null returning *`;
    if (!row) throw new Rejected(401, 'Gawai ini tidak dikenali.');
    const stored = row.progress!;
    const now = Date.now();
    if (progress === undefined || rev <= stored.rev) return { rev: stored.rev, extra: row.extra, now };

    const merged = mergeProgress(stored, rev, progress, (await sessionById(row.session_id)).exam, row.extra, now);
    if (merged !== stored) await tx`update attempts set progress = ${tx.json(asJson(merged))} where id = ${row.id}`;
    // Setelah selesai, kiriman baru diabaikan tetapi tetap dijawab "sudah" agar gawai berhenti mencoba.
    return { rev: Math.max(rev, merged.rev), extra: row.extra, now };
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
  return { report: reportOf(session.exam, row.progress.answers), review: safe ? session.exam : null };
}

/** Buat sesi langsung dari berkas ujian. Halaman guru menyusul bersama login. */
export async function createSession(session: ExamSession): Promise<void> {
  const sql = await db();
  await sql`
    insert into sessions (id, token, name, exam, roster, opens_at, closes_at)
    values (${session.id}, ${session.token}, ${session.name}, ${sql.json(asJson(session.exam))}, ${sql.json(asJson(session.roster))},
            ${new Date(session.opensAt)}, ${new Date(session.closesAt)})`;
}
