/** Ujian, kelas, sesi, dan papan pengawas. Setiap fungsi memeriksa sendiri siapa yang boleh memanggilnya. */
import { randomInt } from 'node:crypto';
import type postgres from 'postgres';
import { sectionEndsAt } from '@/lib/attempt';
import { MAX_RESULTS, pickQuestions, uniqueItems, type BankItem, type Picked } from '@/lib/bank';
import { boardRow, type BoardRow } from '@/lib/board';
import { allQuestions, examProblems, newId, totalMinutes } from '@/lib/exam';
import { Rejected } from '@/lib/exam-client';
import { isExam } from '@/lib/exam-file';
import { analyzeItems } from '@/lib/item-analysis';
import {
  RETENTION_CHOICES,
  type CurrentUser, type ExamDraft, type ExamItem, type ExamSummary, type ParticipantAction, type Person, type SchoolBoard, type SchoolClass, type SessionAnalysis, type SessionItem, type Settings,
} from '@/lib/school';
import { createToken } from '@/lib/session';
import { scoredAnswers, type Stored } from '@/lib/sync';
import type { Exam, ExamSession, Participant } from '@/lib/types';
import { uuid } from './akun';
import { db } from './db';
import { asJson, createSession, forgetSession, moveCode, sessionById, text, toAttempt, type AttemptRow } from './ujian';

type Body = Record<string, unknown>;
const MINUTE = 60_000;
const MAX_ROSTER = 2_000;

const missing = (what: string) => new Rejected(404, `${what} tidak ditemukan, atau kamu tidak punya akses.`);

function staffOnly(user: CurrentUser) {
  if (user.role === 'pengawas') throw new Rejected(403, 'Bagian ini hanya untuk guru dan admin.');
}

export function adminOnly(user: CurrentUser) {
  if (user.role !== 'admin') throw new Rejected(403, 'Bagian ini hanya untuk admin sekolah.');
}

export async function listStaff(): Promise<Person[]> {
  const sql = await db();
  return sql<Person[]>`select id, name, role from users where active order by name`;
}

function idList(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.slice(0, 200).map(uuid))] : [];
}

function cleanRoster(value: unknown): Participant[] {
  if (!Array.isArray(value) || value.length > MAX_ROSTER) throw new Rejected(400, `Daftar siswa tidak dikenali, atau lebih dari ${MAX_ROSTER} orang.`);
  const roster = value.map((p) => ({ number: text(p?.number), name: text(p?.name) }));
  if (roster.some((p) => !p.number || !p.name)) throw new Rejected(400, 'Setiap siswa harus punya nomor dan nama.');
  if (new Set(roster.map((p) => p.number.toLowerCase())).size < roster.length) throw new Rejected(400, 'Ada nomor siswa yang ganda.');
  return roster;
}

// Pengaturan

const DEFAULTS: Settings = { schoolName: '', retentionMonths: 6, aiAllowed: false };

export async function getSettings(): Promise<Settings> {
  const sql = await db();
  const [row] = await sql<{ value: Settings }[]>`select value from settings where key = 'sekolah'`;
  return { ...DEFAULTS, ...row?.value };
}

export async function saveSettings(user: CurrentUser, { schoolName, retentionMonths, aiAllowed }: Body): Promise<void> {
  adminOnly(user);
  if (!RETENTION_CHOICES.includes(retentionMonths as number)) throw new Rejected(400, 'Lama penyimpanan tidak dikenali.');
  const sql = await db();
  const value = sql.json(asJson({ schoolName: text(schoolName), retentionMonths, aiAllowed: aiAllowed === true }));
  await sql`insert into settings (key, value) values ('sekolah', ${value}) on conflict (key) do update set value = ${value}`;
}

/** Hapus data siswa yang sudah melewati batas penyimpanan. Soal dan akun guru tidak ikut terhapus. */
export async function deleteExpired(): Promise<number> {
  const { retentionMonths } = await getSettings();
  const sql = await db();
  const limit = `${retentionMonths} months`;
  const gone = await sql<{ id: string }[]>`delete from sessions where closes_at < now() - ${limit}::interval returning id`;
  gone.forEach(({ id }) => forgetSession(id));
  await sql`delete from classes where used_at < now() - ${limit}::interval`;
  return gone.length;
}

// Ujian

function summarize(exam: Exam): ExamSummary {
  return {
    title: exam.title,
    questions: allQuestions(exam).length,
    minutes: totalMinutes(exam),
    sections: exam.sections.length,
    problems: examProblems(exam).length,
  };
}

/** Syarat SQL: pemilik, guru yang dibagikan, atau admin. */
function canEdit(sql: postgres.Sql, user: CurrentUser) {
  return user.role === 'admin'
    ? sql`true`
    : sql`(e.owner_id = ${user.id} or exists (select 1 from exam_shares s where s.exam_id = e.id and s.user_id = ${user.id}))`;
}

export async function listExams(user: CurrentUser): Promise<ExamItem[]> {
  staffOnly(user);
  const sql = await db();
  const rows = await sql<{ id: string; summary: ExamSummary; owner: Person; shared: Person[] }[]>`
    select e.id, e.summary, json_build_object('id', o.id, 'name', o.name, 'role', o.role) as owner,
      coalesce((
        select json_agg(json_build_object('id', u.id, 'name', u.name, 'role', u.role) order by u.name)
        from exam_shares s join users u on u.id = s.user_id where s.exam_id = e.id
      ), '[]') as shared
    from exams e join users o on o.id = e.owner_id
    where ${canEdit(sql, user)} order by e.updated_at desc`;
  return rows.map(({ summary, ...row }) => ({ ...summary, ...row }));
}

export async function getExam(user: CurrentUser, { id }: Body): Promise<ExamDraft> {
  staffOnly(user);
  const sql = await db();
  const [row] = await sql<{ data: Exam; rev: number }[]>`select e.data, e.rev from exams e where e.id = ${text(id)} and ${canEdit(sql, user)}`;
  if (!row) throw missing('Ujian');
  return { exam: row.data, rev: row.rev };
}

/** `rev` 0 berarti ujian baru. Selain itu harus sama dengan yang terakhir dibaca, supaya dua guru tidak saling menimpa. */
export async function saveExam(user: CurrentUser, { exam, rev }: Body): Promise<{ rev: number }> {
  staffOnly(user);
  if (!isExam(exam) || !/^[\w-]{1,40}$/.test(exam.id)) throw new Rejected(400, 'Isi ujian tidak dikenali.');
  const sql = await db();
  const data = sql.json(asJson(exam));
  const summary = sql.json(asJson(summarize(exam)));
  if (rev === 0) {
    const rows = await sql`insert into exams (id, owner_id, data, summary) values (${exam.id}, ${user.id}, ${data}, ${summary}) on conflict do nothing returning id`;
    if (rows.length === 0) throw new Rejected(409, 'Ujian ini sudah ada.');
    return { rev: 1 };
  }
  const [saved] = await sql<{ rev: number }[]>`
    update exams e set data = ${data}, summary = ${summary}, rev = e.rev + 1, updated_at = now()
    where e.id = ${exam.id} and e.rev = ${Number(rev) || 0} and ${canEdit(sql, user)} returning e.rev`;
  if (saved) return saved;
  await getExam(user, { id: exam.id });
  throw new Rejected(409, 'Ujian ini baru saja diubah di tempat lain. Muat ulang halaman untuk melihat versi terbarunya.');
}

async function ownExam(user: CurrentUser, id: unknown): Promise<string> {
  staffOnly(user);
  const sql = await db();
  const [row] = await sql<{ id: string; owner_id: string }[]>`select id, owner_id from exams where id = ${text(id)}`;
  if (!row || (row.owner_id !== user.id && user.role !== 'admin')) throw missing('Ujian');
  return row.id;
}

/** Sesi yang sudah dibuat tetap berjalan, karena menyimpan salinan soalnya sendiri. */
export async function deleteExam(user: CurrentUser, { id }: Body): Promise<void> {
  const examId = await ownExam(user, id);
  const sql = await db();
  await sql`delete from exams where id = ${examId}`;
}

export async function shareExam(user: CurrentUser, { id, userIds }: Body): Promise<void> {
  const examId = await ownExam(user, id);
  const ids = idList(userIds);
  const sql = await db();
  await sql.begin(async (tx) => {
    await tx`delete from exam_shares where exam_id = ${examId}`;
    await tx`
      insert into exam_shares (exam_id, user_id)
      select ${examId}, u.id from users u join exams e on e.id = ${examId}
      where u.id = any(${ids}::uuid[]) and u.role <> 'pengawas' and u.id <> e.owner_id`;
  });
}

// Bank soal

/** Cari di semua ujian yang boleh dibuka guru ini. Gambarnya tidak ikut dikirim. */
export async function searchQuestions(user: CurrentUser, { query, type, excludeExamId }: Body): Promise<BankItem[]> {
  staffOnly(user);
  const sql = await db();
  const needle = text(query).toLowerCase();
  const wanted = text(type);
  const items = await sql<BankItem[]>`
    select e.id as "examId", q->>'id' as "questionId", e.data->>'title' as "examTitle", e.data->>'subject' as subject,
      q - 'image' as question, q->>'image' is not null as "hasImage"
    from exams e, jsonb_array_elements(e.data->'sections') s, jsonb_array_elements(s->'questions') q
    where ${canEdit(sql, user)} and e.id <> ${text(excludeExamId)} and trim(q->>'prompt') <> ''
      and (${wanted} = '' or q->>'type' = ${wanted})
      and strpos(lower(concat_ws(' ', q->>'prompt', e.data->>'title', e.data->>'subject')), ${needle}) > 0
    order by e.updated_at desc limit ${MAX_RESULTS * 4}`;
  return uniqueItems(items).slice(0, MAX_RESULTS);
}

export async function pickFromBank(user: CurrentUser, { refs }: Body): Promise<Picked> {
  staffOnly(user);
  if (!Array.isArray(refs) || refs.length > 200) throw new Rejected(400, 'Pilihan soal tidak dikenali.');
  const wanted = refs.map((r) => ({ examId: text(r?.examId), questionId: text(r?.questionId) }));
  const sql = await db();
  const rows = await sql<{ data: Exam }[]>`select e.data from exams e where e.id = any(${[...new Set(wanted.map((r) => r.examId))]}) and ${canEdit(sql, user)}`;
  return pickQuestions(rows.map((r) => r.data), wanted);
}

// Kelas

export async function listClasses(user: CurrentUser): Promise<SchoolClass[]> {
  staffOnly(user);
  const sql = await db();
  return sql<SchoolClass[]>`select id, name, roster from classes order by name`;
}

export async function saveClass(user: CurrentUser, { id, name, roster }: Body): Promise<void> {
  staffOnly(user);
  const values = { name: text(name), roster: cleanRoster(roster) };
  if (!values.name) throw new Rejected(400, 'Isi nama kelasnya dulu.');
  if (values.roster.length === 0) throw new Rejected(400, 'Daftar siswanya masih kosong.');
  const sql = await db();
  const json = sql.json(asJson(values.roster));
  if (id === undefined) await sql`insert into classes (name, roster) values (${values.name}, ${json})`;
  else await sql`update classes set name = ${values.name}, roster = ${json}, used_at = now() where id = ${uuid(id)}`;
}

export async function deleteClass(user: CurrentUser, { id }: Body): Promise<void> {
  staffOnly(user);
  const sql = await db();
  await sql`delete from classes where id = ${uuid(id)}`;
}

// Sesi

function sessionTimes(opensAt: unknown, closesAt: unknown) {
  const times = [opensAt, closesAt].map(Number);
  if (!times.every((t) => Number.isFinite(t) && t > 0 && t < 8e15)) throw new Rejected(400, 'Jadwal sesi tidak dikenali.');
  if (times[1] <= times[0]) throw new Rejected(400, 'Waktu tutup harus setelah waktu buka.');
  return { opensAt: times[0], closesAt: times[1] };
}

async function setSupervisors(tx: postgres.Sql | postgres.TransactionSql, sessionId: string, value: unknown) {
  await tx`delete from session_supervisors where session_id = ${sessionId}`;
  await tx`insert into session_supervisors (session_id, user_id) select ${sessionId}, id from users where active and id = any(${idList(value)}::uuid[])`;
}

export async function openSession(user: CurrentUser, body: Body): Promise<{ id: string; token: string }> {
  const { exam } = await getExam(user, { id: body.examId });
  if (examProblems(exam).length > 0) throw new Rejected(400, 'Ujian ini masih punya soal yang perlu dilengkapi.');
  const times = sessionTimes(body.opensAt, body.closesAt);
  const roster = cleanRoster(body.roster ?? []);
  const sql = await db();

  let token: string;
  do token = createToken(() => randomInt(2 ** 32) / 2 ** 32);
  while ((await sql`select 1 from sessions where token = ${token}`).length > 0);

  const session: ExamSession = { id: newId() + newId(), exam, name: text(body.name) || exam.title, token, ...times, roster };
  await createSession(session, user.id);
  await setSupervisors(sql, session.id, body.supervisors);
  if (body.classId !== undefined) await sql`update classes set used_at = now() where id = ${uuid(body.classId)}`;
  return { id: session.id, token };
}

export async function listSessions(user: CurrentUser): Promise<SessionItem[]> {
  const sql = await db();
  const { retentionMonths } = await getSettings();
  const rows = await sql<(Omit<SessionItem, 'opensAt' | 'closesAt' | 'deletesAt'> & { opens_at: Date; closes_at: Date; deletes_at: Date })[]>`
    select s.id, s.name, s.exam_title as "examTitle", s.token, s.opens_at, s.closes_at, u.name as owner,
      s.closes_at + ${`${retentionMonths} months`}::interval as deletes_at
    from sessions s left join users u on u.id = s.created_by
    where ${user.role === 'admin' ? sql`true` : sql`(s.created_by = ${user.id} or exists (select 1 from session_supervisors p where p.session_id = s.id and p.user_id = ${user.id}))`}
    order by s.closes_at desc`;
  return rows.map(({ opens_at, closes_at, deletes_at, ...row }) => ({
    ...row,
    opensAt: opens_at.getTime(),
    closesAt: closes_at.getTime(),
    deletesAt: deletes_at.getTime(),
  }));
}

interface Access {
  id: string;
  manager: boolean;
  supervisors: string[];
}

async function sessionAccess(user: CurrentUser, id: unknown): Promise<Access> {
  const sql = await db();
  const [row] = await sql<{ id: string; created_by: string | null; supervisors: string[] }[]>`
    select id, created_by, array(select user_id::text from session_supervisors where session_id = s.id) as supervisors
    from sessions s where id = ${text(id)}`;
  const manager = row && (user.role === 'admin' || row.created_by === user.id);
  if (!row || !(manager || row.supervisors.includes(user.id))) throw missing('Sesi');
  return { id: row.id, manager, supervisors: row.supervisors };
}

async function manageSession(user: CurrentUser, id: unknown): Promise<string> {
  const access = await sessionAccess(user, id);
  if (!access.manager) throw new Rejected(403, 'Hanya pembuat sesi atau admin yang bisa melakukan ini.');
  return access.id;
}

export async function updateSession(user: CurrentUser, { id, closesAt, supervisors }: Body): Promise<void> {
  const sessionId = await manageSession(user, id);
  const { opensAt } = await sessionById(sessionId);
  const times = sessionTimes(opensAt, closesAt);
  const sql = await db();
  await sql.begin(async (tx) => {
    await tx`update sessions set closes_at = ${new Date(times.closesAt)} where id = ${sessionId}`;
    await setSupervisors(tx, sessionId, supervisors);
  });
  forgetSession(sessionId);
}

export async function deleteSession(user: CurrentUser, { id }: Body): Promise<void> {
  const sessionId = await manageSession(user, id);
  const sql = await db();
  await sql`delete from sessions where id = ${sessionId}`;
  forgetSession(sessionId);
}

function toRow(exam: Exam, participant: Participant, row: AttemptRow | undefined, now: number, manager: boolean): BoardRow {
  const { progress } = row ?? {};
  const base = boardRow(exam, participant, row && progress ? toAttempt(row, progress) : undefined, now, {
    withScore: manager,
    scored: progress ? scoredAnswers(progress, row!.late_rejected) : undefined,
  });
  if (!row) return base;
  return {
    ...base,
    id: row.id,
    status: progress ? base.status : 'ready',
    late: allQuestions(exam).flatMap((q, i) => (progress && q.id in progress.late ? [i + 1] : [])),
    lateRejected: row.late_rejected,
    moveCode: row.move_hash && moveCode(row.move_hash),
  };
}

export async function getBoard(user: CurrentUser, { id }: Body): Promise<SchoolBoard> {
  const { manager, supervisors, id: sessionId } = await sessionAccess(user, id);
  const { exam, roster, ...session } = await sessionById(sessionId);
  const sql = await db();
  const attempts = await sql<AttemptRow[]>`select * from attempts where session_id = ${sessionId} order by created_at`;
  const now = Date.now();
  const byNumber = new Map(attempts.map((row) => [row.number, row]));
  const participants = roster.length > 0 ? roster : attempts.map(({ number, name }) => ({ number, name }));
  return {
    ...session,
    examTitle: exam.title,
    sectionTitles: exam.sections.map((s) => s.title),
    questionCount: allQuestions(exam).length,
    rows: participants.map((p) => toRow(exam, p, byNumber.get(p.number), now, manager)),
    now,
    manager,
    supervisors,
  };
}

/** Hanya untuk pembuat sesi dan admin, karena memuat soal dan kuncinya. */
export async function getAnalysis(user: CurrentUser, { id }: Body): Promise<SessionAnalysis> {
  const sessionId = await manageSession(user, id);
  const { exam, name } = await sessionById(sessionId);
  const sql = await db();
  const rows = await sql<Pick<AttemptRow, 'progress' | 'late_rejected'>[]>`
    select progress, late_rejected from attempts where session_id = ${sessionId} and progress->>'finishedAt' is not null`;
  return { name, analysis: analyzeItems(exam, rows.map((row) => scoredAnswers(row.progress!, row.late_rejected))) };
}

/** Tambah menit pada bagian yang sedang dikerjakan. */
function addMinutes(extra: number[], section: number, minutes: number): number[] {
  const next = Array.from({ length: Math.max(extra.length, section + 1) }, (_, i) => extra[i] ?? 0);
  next[section] += minutes;
  return next;
}

export async function actOnParticipant(user: CurrentUser, { sessionId, attemptId, ...body }: Body): Promise<void> {
  const access = await sessionAccess(user, sessionId);
  const { exam } = await sessionById(access.id);
  const act = body as unknown as ParticipantAction;
  const sql = await db();

  await sql.begin(async (tx) => {
    const [row] = await tx<AttemptRow[]>`select * from attempts where id = ${uuid(attemptId)} and session_id = ${access.id} for update`;
    if (!row) throw missing('Peserta');
    const { progress } = row;
    const save = (next: Stored, round: number, extra = row.extra) =>
      tx`update attempts set progress = ${tx.json(asJson(next))}, round = ${round}, extra = ${tx.json(extra)} where id = ${row.id}`;
    const minutes = 'minutes' in act && Number.isInteger(act.minutes) ? Math.min(120, Math.max(1, act.minutes)) : 5;

    switch (act.action) {
      case 'waktu':
        if (!progress || progress.finishedAt !== null) throw new Rejected(409, 'Peserta ini tidak sedang mengerjakan.');
        await tx`update attempts set extra = ${tx.json(addMinutes(row.extra, progress.sectionIndex, minutes))} where id = ${row.id}`;
        break;
      case 'akhiri':
        if (!progress || progress.finishedAt !== null) throw new Rejected(409, 'Peserta ini tidak sedang mengerjakan.');
        await save({ ...progress, finishedAt: Date.now(), away: false, forced: true }, row.round + 1);
        break;
      case 'buka': {
        if (!progress || progress.finishedAt === null) throw new Rejected(409, 'Ujian peserta ini belum selesai.');
        const left = sectionEndsAt(toAttempt(row, progress), exam) - Date.now();
        const missingMinutes = Math.max(0, Math.ceil((minutes * MINUTE - left) / MINUTE));
        await save({ ...progress, finishedAt: null, forced: undefined }, row.round + 1, addMinutes(row.extra, progress.sectionIndex, missingMinutes));
        break;
      }
      case 'pindah':
        if (!row.move_hash || moveCode(row.move_hash) !== act.code) throw new Rejected(409, 'Permintaannya sudah berubah. Cocokkan lagi kodenya.');
        await tx`update attempts set device_hash = move_hash, move_hash = null where id = ${row.id}`;
        break;
      case 'terlambat':
        await tx`update attempts set late_rejected = ${act.reject === true} where id = ${row.id}`;
        break;
      case 'hapus':
        // Pengawas hanya boleh melepas nomor yang salah ketik. Jawaban yang sudah ada dijaga pembuat sesi.
        if (progress && !access.manager) throw new Rejected(403, 'Hanya pembuat sesi atau admin yang bisa menghapus jawaban.');
        await tx`delete from attempts where id = ${row.id}`;
        break;
      default:
        throw new Rejected(400, 'Tindakan tidak dikenali.');
    }
  });
}
