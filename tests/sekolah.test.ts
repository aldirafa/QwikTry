/** Butuh Postgres, lihat tests/server.test.ts. Semua tabel di database tes ini dikosongkan dulu. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { tkaExam } from '@/lib/demo/exams/tka';
import { allQuestions, newId } from '@/lib/exam';
import type { Rejected } from '@/lib/exam-client';
import type { CurrentUser, Role } from '@/lib/school';
import { progressOf } from '@/lib/sync';
import type { Exam } from '@/lib/types';

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)('versi sekolah', async () => {
  if (url) process.env.DATABASE_URL = url;
  const { changePassword, createAccount, hasUsers, login, resetPassword, setup, updateAccount, userOf } = await import('@/lib/server/akun');
  const school = await import('@/lib/server/sekolah');
  const exam = await import('@/lib/server/ujian');
  const { db } = await import('@/lib/server/db');

  const status = (work: Promise<unknown>) => work.then(() => 200, (cause: Rejected) => cause.status ?? cause);
  const key = (char: string) => char.repeat(64);
  const people = {} as Record<'admin' | 'siti' | 'budi' | 'awas', CurrentUser>;
  let examId = '';

  async function person(username: string, role: Role): Promise<CurrentUser> {
    const { password } = await createAccount({ username, name: username, role });
    return (await userOf(await login({ username, password }, 'ip')))!;
  }

  async function open(user: CurrentUser, extra: object = {}) {
    const now = Date.now();
    const roster = [{ number: '1', name: 'Ani' }, { number: '2', name: 'Bima' }];
    return school.openSession(user, { examId, name: 'Tes', opensAt: now - 1000, closesAt: now + 3_600_000, roster, supervisors: [people.awas.id], ...extra });
  }

  beforeAll(async () => {
    process.env.KODE_PEMASANGAN = 'kode-rahasia';
    const sql = await db();
    await sql`truncate users, logins, exams, exam_shares, classes, settings, sessions, session_supervisors, attempts`;
  });
  afterAll(async () => {
    const sql = await db();
    await sql`truncate users, logins, exams, exam_shares, classes, settings, sessions, session_supervisors, attempts`;
  });

  test('akun pertama butuh kode, dan hanya bisa dibuat satu kali', async () => {
    const form = { name: 'Admin', username: 'admin', password: 'rahasia-sekali' };
    expect(await hasUsers()).toBe(false);
    expect(await status(setup({ ...form, code: 'tebakan' }))).toBe(403);
    people.admin = (await userOf(await setup({ ...form, code: 'kode-rahasia' })))!;
    expect(people.admin).toMatchObject({ role: 'admin', mustChange: false });
    expect(await status(setup({ ...form, username: 'lain', code: 'kode-rahasia' }))).toBe(409);
  });

  test('kata sandi dari admin wajib diganti, dan reset mengeluarkan semua perangkat', async () => {
    const { password } = await createAccount({ username: 'Dewi', name: 'Dewi', role: 'guru' });
    const token = await login({ username: 'dewi', password }, 'ip');
    const user = (await userOf(token))!;
    expect(user.mustChange).toBe(true);
    expect(await status(changePassword(user, { old: 'salah', password: 'sandi-baru-1' }, token))).toBe(403);
    await changePassword(user, { old: password, password: 'sandi-baru-1' }, token);
    expect((await userOf(token))!.mustChange).toBe(false);
    await resetPassword({ id: user.id });
    expect(await userOf(token)).toBeNull();
    expect(await status(login({ username: 'dewi', password: 'sandi-baru-1' }, 'ip'))).toBe(401);
  });

  test('tebakan kata sandi dibatasi', async () => {
    const guess = () => status(login({ username: 'admin', password: 'tebak' }, 'penebak'));
    for (let i = 0; i < 8; i++) expect(await guess()).toBe(401);
    expect(await guess()).toBe(429);
    expect(await status(login({ username: 'admin', password: 'rahasia-sekali' }, 'ip-lain'))).toBe(200);
  });

  test('akun yang dimatikan langsung keluar, dan admin tidak bisa mengunci dirinya', async () => {
    const { password } = await createAccount({ username: 'keluar', name: 'Keluar', role: 'guru' });
    const token = await login({ username: 'keluar', password }, 'ip');
    const user = (await userOf(token))!;
    await updateAccount(people.admin, { ...user, active: false });
    expect(await userOf(token)).toBeNull();
    expect(await status(updateAccount(people.admin, { ...people.admin, role: 'guru', active: true }))).toBe(400);
  });

  test('ujian hanya terlihat oleh pemilik, guru yang dibagikan, dan admin', async () => {
    Object.assign(people, { siti: await person('siti', 'guru'), budi: await person('budi', 'guru'), awas: await person('awas', 'pengawas') });
    const mine: Exam = { ...tkaExam, id: newId() };
    examId = mine.id;
    await school.saveExam(people.siti, { exam: mine, rev: 0 });
    expect(await school.listExams(people.budi)).toEqual([]);
    expect(await status(school.getExam(people.budi, { id: examId }))).toBe(404);
    expect(await status(school.saveExam(people.budi, { exam: mine, rev: 1 }))).toBe(404);
    expect(await status(school.shareExam(people.budi, { id: examId, userIds: [people.budi.id] }))).toBe(404);
    expect(await status(school.listExams(people.awas))).toBe(403);
    expect(await status(school.getExam(people.awas, { id: examId }))).toBe(403);
    expect(await school.listExams(people.admin)).toHaveLength(1);

    await school.shareExam(people.siti, { id: examId, userIds: [people.budi.id, people.awas.id] });
    const [shared] = await school.listExams(people.budi);
    expect(shared).toMatchObject({ id: examId, owner: { name: 'siti' }, shared: [{ name: 'budi' }], problems: 0 });
    expect(await status(school.deleteExam(people.budi, { id: examId }))).toBe(404);
  });

  test('dua guru yang mengedit bersamaan tidak saling menimpa', async () => {
    const { exam: data, rev } = await school.getExam(people.siti, { id: examId });
    expect(await school.saveExam(people.budi, { exam: data, rev })).toEqual({ rev: rev + 1 });
    expect(await status(school.saveExam(people.siti, { exam: data, rev }))).toBe(409);
    expect(await status(school.saveExam(people.siti, { exam: { ...data, sections: [] }, rev: rev + 1 }))).toBe(400);
  });

  test('pengawas memantau sesi yang ditugaskan tanpa melihat soal, kunci, atau nilai', async () => {
    const { id, token } = await open(people.siti);
    await exam.siapkan({ token, number: '1', key: key('a') });
    const watched = await school.getBoard(people.awas, { id });
    expect(watched.rows.map((r) => r.status)).toEqual(['ready', 'absent']);
    await exam.mulai({ key: key('a') });
    const board = await school.getBoard(people.awas, { id });
    expect(board.manager).toBe(false);
    expect(board.rows[0]).toMatchObject({ status: 'working', score: null, sectionScores: [] });
    const text = JSON.stringify(board);
    for (const q of allQuestions(tkaExam)) expect(text).not.toContain(JSON.stringify(q.prompt).slice(1, 30));
    expect((await school.getBoard(people.siti, { id })).rows[0].score).not.toBeNull();
    expect(await status(school.getBoard(people.budi, { id }))).toBe(404);
    expect(await status(school.updateSession(people.awas, { id, closesAt: Date.now() + 9e6, supervisors: [] }))).toBe(403);
    expect(await status(school.deleteSession(people.awas, { id }))).toBe(403);
    expect(await school.listSessions(people.budi)).toEqual([]);
    expect(await school.listSessions(people.awas)).toHaveLength(1);
  });

  test('pindah gawai butuh izin, dan jawabannya ikut', async () => {
    const { id, token } = await open(people.siti);
    await exam.siapkan({ token, number: '1', key: key('b') });
    const { attempt } = await exam.mulai({ key: key('b') });
    const q = allQuestions(tkaExam).find((item) => item.type === 'single')!;
    const answers = { [q.id]: q.type === 'single' ? q.options[1].id : '' };
    await exam.kirim({ key: key('b'), rev: 1, round: 0, progress: { ...progressOf(attempt), answers } });

    const { code } = await exam.pindah({ token, number: '1', key: key('c') });
    expect(await status(exam.siapkan({ token, number: '1', key: key('c') }))).toBe(409);
    const [row] = (await school.getBoard(people.awas, { id })).rows;
    expect(row.moveCode).toBe(code);
    const act = (body: object) => school.actOnParticipant(people.awas, { sessionId: id, attemptId: row.id, ...body });
    expect(await status(act({ action: 'pindah', code: 'xxx' }))).toBe(409);
    await act({ action: 'pindah', code });
    expect((await exam.masuk({ token, number: '1', key: key('c') })).resuming).toBe(true);
    expect((await exam.mulai({ key: key('c') })).attempt.answers).toEqual(answers);
    expect(await status(exam.kirim({ key: key('b'), rev: 2 }))).toBe(401);
    expect(await status(act({ action: 'hapus' }))).toBe(403);
  });

  test('akhiri, buka lagi, dan tambah waktu sampai ke gawai', async () => {
    const { id, token } = await open(people.siti);
    await exam.siapkan({ token, number: '2', key: key('d') });
    await exam.mulai({ key: key('d') });
    const row = () => school.getBoard(people.siti, { id }).then((board) => board.rows[1]);
    const attemptId = (await row()).id;
    const act = (body: object) => school.actOnParticipant(people.awas, { sessionId: id, attemptId, ...body });

    await act({ action: 'waktu', minutes: 5 });
    expect((await exam.kirim({ key: key('d'), rev: 0, round: 0 })).extra).toEqual([5]);
    await act({ action: 'akhiri' });
    const ended = await exam.kirim({ key: key('d'), rev: 0, round: 0 });
    expect(ended.attempt!.finishedAt).not.toBeNull();
    expect(await status(act({ action: 'waktu', minutes: 5 }))).toBe(409);
    await act({ action: 'buka', minutes: 5 });
    const reopened = await exam.kirim({ key: key('d'), rev: 0, round: ended.round });
    expect(reopened.attempt!.finishedAt).toBeNull();
    expect((await row()).endsAt).toBeGreaterThan(Date.now() + 4 * 60_000);
    // Peserta dari sesi lain tidak bisa dijangkau lewat sesi ini.
    const other = await open(people.siti);
    expect(await status(school.actOnParticipant(people.awas, { sessionId: other.id, attemptId, action: 'akhiri' }))).toBe(404);
  });

  test('menolak jawaban terlambat mengembalikan nilai ke sebelum waktu habis', async () => {
    const { id, token } = await open(people.siti);
    await exam.siapkan({ token, number: '1', key: key('e') });
    const { attempt } = await exam.mulai({ key: key('e') });
    const sql = await db();
    const past = Date.now() - 24 * 3_600_000;
    await sql`update attempts set progress = progress || ${sql.json({ startedAt: past, sectionStartedAt: past })} where device_hash = ${exam.hash(key('e'))}`;
    const q = allQuestions(tkaExam).find((item) => item.type === 'single')!;
    const progress = { ...progressOf(attempt), answers: { [q.id]: q.type === 'single' ? q.correctId : '' }, finishedAt: Date.now() };
    await exam.kirim({ key: key('e'), rev: 1, round: 0, progress });
    const row = () => school.getBoard(people.siti, { id }).then((board) => board.rows[0]);
    const before = await row();
    expect(before).toMatchObject({ late: [allQuestions(tkaExam).indexOf(q) + 1], lateRejected: null });
    expect(before.score!.earned).toBe(q.points);
    await school.actOnParticipant(people.awas, { sessionId: id, attemptId: before.id, action: 'terlambat', reject: true });
    expect((await row()).score!.earned).toBe(0);
    expect((await exam.hasil({ key: key('e') })).report.score.earned).toBe(0);
  });

  test('peserta yang sudah mulai bisa kembali setelah token berakhir, peserta baru tidak', async () => {
    const { id, token } = await open(people.siti);
    await exam.siapkan({ token, number: '1', key: key('9') });
    await exam.mulai({ key: key('9') });
    const sql = await db();
    await sql`update sessions set opens_at = now() - interval '1 hour', closes_at = now() - interval '1 minute' where id = ${id}`;
    exam.forgetSession(id);
    expect((await exam.masuk({ token, number: '1', key: key('9') })).resuming).toBe(true);
    expect(await status(exam.masuk({ token, number: '2' }))).toBe(404);
  });

  test('data lewat batas simpan terhapus, soal dan akun tidak', async () => {
    const { id } = await open(people.siti);
    const kept = await open(people.siti);
    await school.saveClass(people.budi, { name: 'XII IPS 1', roster: [{ number: '1', name: 'Ani' }] });
    const sql = await db();
    await sql`update sessions set closes_at = now() - interval '6 months 1 day' where id = ${id}`;
    await sql`update classes set used_at = now() - interval '7 months'`;
    expect(await school.deleteExpired()).toBe(1);
    expect(await status(school.getBoard(people.siti, { id }))).toBe(404);
    expect(await status(school.getBoard(people.siti, { id: kept.id }))).toBe(200);
    expect(await school.listClasses(people.siti)).toEqual([]);
    expect(await school.listExams(people.siti)).toHaveLength(1);
    expect(await status(school.saveSettings(people.siti, { schoolName: 'x', retentionMonths: 1 }))).toBe(403);
    expect(await status(school.saveSettings(people.admin, { schoolName: 'x', retentionMonths: 0 }))).toBe(400);
  });

  test('bank soal hanya mencari di ujian yang boleh dibuka, dan analisis hanya untuk pembuat sesi', async () => {
    const id = newId();
    const mine: Exam = { ...tkaExam, id, title: 'Ujian rahasia Siti' };
    await school.saveExam(people.siti, { exam: mine, rev: 0 });
    const find = (user: CurrentUser, extra: object = {}) => school.searchQuestions(user, { query: 'rahasia siti', type: '', excludeExamId: '', ...extra });

    const found = await find(people.siti);
    expect(found).toHaveLength(allQuestions(mine).length);
    expect(found.every((i) => !('image' in i.question))).toBe(true);
    expect((await find(people.siti, { type: 'judgment' })).every((i) => i.question.type === 'judgment')).toBe(true);
    expect(await find(people.siti, { excludeExamId: id })).toEqual([]);
    expect(await find(people.siti, { query: '%' })).toEqual([]);
    expect(await find(people.budi)).toEqual([]);
    expect(await status(find(people.awas))).toBe(403);

    const refs = [{ examId: id, questionId: allQuestions(mine)[0].id }];
    expect((await school.pickFromBank(people.siti, { refs })).questions).toHaveLength(1);
    expect((await school.pickFromBank(people.budi, { refs })).questions).toEqual([]);

    const session = await school.openSession(people.siti, { examId: id, name: 'Bank', opensAt: Date.now() - 1000, closesAt: Date.now() + 3_600_000, roster: [], supervisors: [people.awas.id] });
    expect(await school.getAnalysis(people.siti, { id: session.id })).toMatchObject({ name: 'Bank', analysis: { participants: 0 } });
    expect(await status(school.getAnalysis(people.awas, { id: session.id }))).toBe(403);
    expect(await status(school.getAnalysis(people.budi, { id: session.id }))).toBe(404);
  });

  test('draf AI menahan sesi di server, dan izin AI mati sampai admin menyalakannya', async () => {
    const id = newId();
    const [first, ...rest] = tkaExam.sections[0].questions;
    const withDraft: Exam = { ...tkaExam, id, sections: [{ ...tkaExam.sections[0], questions: [{ ...first, draft: 'cek kunci' }, ...rest] }] };
    const { rev } = await school.saveExam(people.siti, { exam: withDraft, rev: 0 });
    const times = { opensAt: Date.now() - 1000, closesAt: Date.now() + 3_600_000 };
    expect(await status(school.openSession(people.siti, { examId: id, ...times }))).toBe(400);
    await school.saveExam(people.siti, { exam: { ...tkaExam, id }, rev });
    expect(await status(school.openSession(people.siti, { examId: id, ...times }))).toBe(200);

    expect((await school.getSettings()).aiAllowed).toBe(false);
    await school.saveSettings(people.admin, { schoolName: 'x', retentionMonths: 6, aiAllowed: true });
    expect((await school.getSettings()).aiAllowed).toBe(true);
  });
});
