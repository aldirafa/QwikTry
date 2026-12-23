/** Butuh Postgres. Jalankan dengan TEST_DATABASE_URL yang menunjuk ke database kosong khusus tes. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { tkaExam } from '@/lib/demo/exams/tka';
import { allQuestions, newId } from '@/lib/exam';
import type { Rejected } from '@/lib/exam-client';
import { progressOf } from '@/lib/sync';
import type { ExamSession } from '@/lib/types';

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)('server ujian', async () => {
  if (url) process.env.DATABASE_URL = url;
  const { createSession, hasil, kirim, masuk, mulai, siapkan } = await import('@/lib/server/ujian');
  const { db } = await import('@/lib/server/db');
  const key = (char: string) => char.repeat(64);
  const token = 'TESAAA';
  const session: ExamSession = {
    id: newId(),
    exam: tkaExam,
    name: 'Tes',
    token,
    opensAt: Date.now() - 1000,
    closesAt: Date.now() + 3_600_000,
    roster: [{ number: 'A-1', name: 'Ani' }, { number: 'A-2', name: 'Budi' }, { number: 'A-3', name: 'Cici' }],
  };
  const status = (work: Promise<unknown>) => work.then(() => 200, (cause: Rejected) => cause.status);

  beforeAll(async () => {
    const sql = await db();
    await sql`delete from sessions where token = ${token}`;
    await createSession(session);
  });
  afterAll(async () => {
    const sql = await db();
    await sql`delete from sessions where token = ${token}`;
    await sql.end();
  });

  test('memeriksa data tidak mengunci nomor', async () => {
    expect((await masuk({ token, number: 'a-1' })).participant.name).toBe('Ani');
    expect(await status(siapkan({ token, number: 'A-1', key: key('a') }))).toBe(200);
  });

  test('gawai lain ditolak, gawai yang sama boleh mengulang', async () => {
    expect(await status(masuk({ token, number: 'A-1' }))).toBe(409);
    expect(await status(siapkan({ token, number: 'A-1', key: key('b') }))).toBe(409);
    expect(await status(siapkan({ token, number: 'A-1', key: key('a') }))).toBe(200);
    expect(await status(masuk({ token: 'SALAH1', number: 'A-1' }))).toBe(404);
  });

  test('dua gawai yang datang bersamaan: tepat satu yang dapat', async () => {
    const results = await Promise.all(['1', '2', '3', '4', '5', '6'].map((c) => status(siapkan({ token, number: 'A-2', key: key(c) }))));
    expect(results.toSorted()).toEqual([200, 409, 409, 409, 409, 409]);
  });

  test('waktu mulai tidak berubah walau diminta ulang', async () => {
    const [first, second] = [await mulai({ key: key('a') }), await mulai({ key: key('a') })];
    expect(second.attempt.startedAt).toBe(first.attempt.startedAt);
    expect(second.attempt.seed).toBe(first.attempt.seed);
  });

  test('kiriman yang tiba bersamaan dan terbalik berakhir di revisi terbesar', async () => {
    const { attempt } = await mulai({ key: key('a') });
    const question = allQuestions(tkaExam).find((q) => q.type === 'single')!;
    const send = (rev: number) =>
      kirim({ key: key('a'), rev, progress: { ...progressOf(attempt), answers: { [question.id]: question.type === 'single' && question.options[rev % 4].id } } });
    await Promise.all([5, 3, 8, 1, 7, 2, 6, 4].map(send));
    const after = await mulai({ key: key('a') });
    expect(after.rev).toBe(8);
    expect(after.attempt.answers).toEqual({ [question.id]: question.type === 'single' ? question.options[0].id : '' });
  });

  test('nilai baru keluar setelah selesai, dan kuncinya menunggu sesi ditutup', async () => {
    expect(await status(hasil({ key: key('a') }))).toBe(409);
    const { attempt, rev } = await mulai({ key: key('a') });
    await kirim({ key: key('a'), rev: rev + 1, progress: { ...progressOf(attempt), finishedAt: Date.now() } });
    const result = await hasil({ key: key('a') });
    expect(result.report.score.total).toBeGreaterThan(0);
    expect(result.review).toBeNull();
  });

  test('gawai yang tidak dikenal ditolak', async () => {
    expect(await status(kirim({ key: key('f'), rev: 1 }))).toBe(401);
    expect(await status(kirim({ key: "' or 1=1", rev: 1 }))).toBe(401);
  });
});
