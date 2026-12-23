import { describe, expect, test } from 'bun:test';
import { catchUp, startAttempt } from '@/lib/attempt';
import { snbtExam } from '@/lib/demo/exams/snbt';
import { tkaExam } from '@/lib/demo/exams/tka';
import { allQuestions } from '@/lib/exam';
import { createExamClient, Rejected, type Device, type Saved } from '@/lib/exam-client';
import { toPaper } from '@/lib/paper';
import { createRandom } from '@/lib/random';
import { LATE_GRACE, mergeProgress, progressOf, receive, scoredAnswers, type Stored } from '@/lib/sync';
import type { Answer, Exam, Paper, PaperQuestion } from '@/lib/types';

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;

const attemptFor = (exam: Exam) => startAttempt({ id: 's', exam }, { number: '1', name: 'Ani' }, NOW, 7);
const storedFor = (exam: Exam): Stored => ({ ...progressOf(attemptFor(exam)), seed: 7, startedAt: NOW, rev: 0, late: {} });

function anyAnswer(q: PaperQuestion, pick: number): Answer {
  if (q.type === 'single') return q.options[pick % q.options.length].id;
  if (q.type === 'multi') return [q.options[pick % q.options.length].id];
  if (q.type === 'short') return `jawaban ${pick}`;
  return Object.fromEntries(q.statements.map((s, i) => [s.id, (pick + i) % 2 === 0]));
}

test('naskah peserta tidak memuat kunci atau pembahasan', () => {
  for (const exam of [tkaExam, snbtExam]) {
    const text = JSON.stringify(toPaper(exam));
    expect(text).not.toMatch(/"(correctId|correctIds|accepted|explanation|answer)"/);
  }
});

describe('mergeProgress', () => {
  const [first, ...rest] = snbtExam.sections[0].questions;
  const answer = anyAnswer(first, 0);
  const base = storedFor(snbtExam);
  const send = (stored: Stored, patch: object, now = NOW + 1000, rev = stored.rev + 1, extra: number[] = []) =>
    mergeProgress(stored, rev, { ...progressOf(stored), ...patch }, snbtExam, extra, now);

  test('kiriman lama dan ganda diabaikan', () => {
    const after = send(base, { answers: { [first.id]: answer } });
    expect(after.answers[first.id]).toEqual(answer);
    expect(send(after, { answers: {} }, NOW + 2000, 1)).toBe(after);
  });

  test('isi yang tidak cocok dengan soal dibuang', () => {
    const after = send(base, { answers: { [first.id]: { palsu: 1 }, asing: 'x' }, flagged: ['asing', rest[0].id, 5], leaves: -3, currentQuestionId: 'asing' });
    expect(after.answers).toEqual({});
    expect(after.flagged).toEqual([rest[0].id]);
    expect(after.leaves).toBe(0);
    expect(after.currentQuestionId).toBe(first.id);
  });

  test('bagian yang sudah ditutup tidak bisa diubah, bagian berikutnya belum bisa diisi', () => {
    const later = snbtExam.sections[2].questions[0];
    const moved = send(base, { sectionIndex: 1, sectionStartedAt: NOW + 500, answers: { [first.id]: answer, [later.id]: anyAnswer(later, 0) } });
    expect(moved.sectionIndex).toBe(1);
    expect(moved.answers).toEqual({ [first.id]: answer });
    const back = send(moved, { sectionIndex: 0, answers: {} });
    expect(back.sectionIndex).toBe(1);
    expect(back.answers).toEqual({ [first.id]: answer });
  });

  test('waktu mulai bagian tidak bisa dimundurkan ke masa depan', () => {
    const deadline = NOW + snbtExam.sections[0].minutes * MINUTE;
    const cheat = send(base, { sectionIndex: 1, sectionStartedAt: deadline + 90 * MINUTE }, deadline + 100 * MINUTE);
    expect(cheat.sectionStartedAt).toBe(deadline);
  });

  test('jawaban yang datang setelah waktu habis diterima dan ditandai terlambat', () => {
    const deadline = NOW + snbtExam.sections[0].minutes * MINUTE;
    const patch = { answers: { [first.id]: answer } };
    expect(send(base, patch, deadline + LATE_GRACE).late).toEqual({});
    const late = send(base, patch, deadline + LATE_GRACE + 1);
    expect(late.late).toEqual({ [first.id]: null });
    expect(late.answers[first.id]).toEqual(answer);
    expect(send(base, patch, deadline + LATE_GRACE + 1, 1, [5]).late).toEqual({});
  });

  test('setelah selesai tidak ada yang berubah', () => {
    const done = send(base, { finishedAt: NOW + 900 });
    expect(done.finishedAt).toBe(NOW + 900);
    expect(send(done, { finishedAt: null, answers: { [first.id]: answer } })).toBe(done);
  });
});

/** Server, jaringan, jam, dan penyimpanan tiruan. Semuanya berjalan di waktu palsu. */
function world(exam: Exam, seed: number) {
  const random = createRandom(seed);
  const timers: { at: number; run: () => void }[] = [];
  const w = { now: NOW, online: true, loss: 0, stored: null as Stored | null, extra: [] as number[], posts: 0, clockSkew: 0, round: 0 };
  let disk: string | null = null;
  let paper: Paper | null = null;
  let owner: string | null = null;

  const device: Device = {
    read: () => JSON.parse(disk ?? 'null') as Saved | null,
    write: (saved) => void (disk = JSON.stringify(saved)),
    readPaper: async () => paper,
    writePaper: async (value) => void (paper = value),
    prepare: async () => {},
    newKey: () => `kunci-${random()}`,
    now: () => w.now + w.clockSkew,
    later(run, ms) {
      const timer = { at: w.now + ms, run };
      timers.push(timer);
      return () => void (timers.includes(timer) && timers.splice(timers.indexOf(timer), 1));
    },
    async post(action, body) {
      const { key, rev, progress, round, ranOut } = body as { key: string; rev: number; round: number; ranOut?: boolean; progress?: unknown };
      w.posts++;
      if (!w.online || random() < w.loss) throw new Error('jaringan');
      if (action === 'siapkan') {
        if (owner && owner !== key) throw new Rejected(409, 'dipakai');
        owner = key;
      } else if (owner !== key) throw new Rejected(401, 'asing');
      if (action === 'mulai') w.stored ??= { ...storedFor(exam), sectionStartedAt: w.now, startedAt: w.now };
      if (action === 'kirim') Object.assign(w, receive(w.stored!, w.round, { rev, round, progress, ranOut }, exam, w.extra, w.now));
      // Balasan juga bisa hilang, padahal server sudah mencatatnya.
      if (random() < w.loss) throw new Error('balasan hilang');
      const attempt = () => ({ ...attemptFor(exam), ...progressOf(w.stored!) });
      const replies: Record<string, () => unknown> = {
        siapkan: () => ({ sessionName: 'Sesi', paper: toPaper(exam) }),
        mulai: () => ({ attempt: attempt(), extra: w.extra, rev: w.stored!.rev, round: w.round, now: w.now }),
        kirim: () => ({ rev: Math.max(rev, w.stored!.rev), extra: w.extra, round: w.round, now: w.now, attempt: round < w.round ? attempt() : undefined }),
      };
      return structuredClone(replies[action]()) as never;
    },
  };

  const settle = async () => {
    for (let i = 0; i < 12; i++) await Promise.resolve();
  };
  async function advance(ms: number) {
    await settle();
    const until = w.now + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      if (!timers[0] || timers[0].at > until) break;
      const timer = timers.shift()!;
      w.now = Math.max(w.now, timer.at);
      timer.run();
      await settle();
    }
    w.now = until;
    await settle();
  }
  async function begin() {
    const client = createExamClient(device);
    for (let i = 0; i < 100; i++) if (await client.begin('TOKEN', '1').then(() => true, () => false)) break;
    await settle();
    return client;
  }
  async function reload() {
    timers.length = 0;
    const client = createExamClient(device);
    await client.open();
    await settle();
    return client;
  }
  return { w, device, random, advance, begin, reload, settle, release: () => (owner = 'lain') };
}

describe('klien ujian', () => {
  test('menjawab saat internet putus, memuat ulang halaman, lalu semuanya terkirim', async () => {
    const { w, begin, advance, reload } = world(tkaExam, 1);
    let client = await begin();
    const questions = allQuestions(toPaper(tkaExam));
    const answers = Object.fromEntries(questions.map((q, i) => [q.id, anyAnswer(q, i)]));
    const put = (q: PaperQuestion) => client.update((a) => ({ ...a, answers: { ...a.answers, [q.id]: answers[q.id] } }));

    questions.slice(0, 3).forEach(put);
    await advance(2_000);
    expect(Object.keys(w.stored!.answers)).toHaveLength(3);

    w.online = false;
    questions.slice(3, 5).forEach(put);
    await advance(60_000);
    expect(client.getState().link).toBe('lost');
    client = await reload();
    expect(client.getState().saved!.attempt!.answers).toEqual(Object.fromEntries(Object.entries(answers).slice(0, 5)));
    questions.slice(5).forEach(put);
    await advance(60_000);
    expect(Object.keys(w.stored!.answers)).toHaveLength(3);
    expect(await client.leave()).toBe(false);

    w.online = true;
    await advance(25_000);
    expect(client.getState().link).toBe('ok');
    expect(w.stored!.answers).toEqual(answers);
    expect(w.stored!.late).toEqual({});
  });

  test('jam gawai yang salah satu jam tidak mengubah sisa waktu', async () => {
    const { w, begin, advance } = world(tkaExam, 2);
    w.clockSkew = -60 * MINUTE;
    const client = await begin();
    await advance(15_000);
    expect(Math.abs(client.now() - w.now)).toBeLessThan(50);
  });

  test('tambahan waktu dari pengawas sampai ke gawai', async () => {
    const { w, begin, advance } = world(tkaExam, 3);
    const client = await begin();
    w.extra = [5];
    await advance(12_000);
    expect(client.getState().saved!.attempt!.extraMinutes).toBe(5);
  });

  test('waktu habis saat internet putus, lalu pengawas menambah waktu: ujian terbuka lagi', async () => {
    const { w, begin, advance } = world(tkaExam, 5);
    const client = await begin();
    const [first, second] = allQuestions(toPaper(tkaExam));
    w.online = false;
    client.update((a) => ({ ...a, answers: { [first.id]: anyAnswer(first, 1) } }));
    await advance(tkaExam.sections[0].minutes * MINUTE + 1000);
    client.update((a) => catchUp(a, tkaExam, client.now()));
    expect(client.getState().saved!.attempt!.finishedAt).not.toBeNull();
    w.extra = [10];
    w.online = true;
    await advance(20_000);
    expect(client.getState().saved!.attempt!.finishedAt).toBeNull();
    expect(w.stored!.finishedAt).toBeNull();
    client.update((a) => ({ ...a, answers: { ...a.answers, [second.id]: anyAnswer(second, 1) } }));
    await advance(5_000);
    expect(Object.keys(w.stored!.answers)).toEqual([first.id, second.id]);
    client.update((a) => ({ ...a, finishedAt: client.now() }));
    await advance(5_000);
    expect(w.stored!.finishedAt).not.toBeNull();
  });

  test('menekan selesai sendiri tidak dibuka lagi oleh tambahan waktu', async () => {
    const { w, begin, advance } = world(tkaExam, 6);
    const client = await begin();
    w.extra = [5];
    client.update((a) => ({ ...a, finishedAt: client.now() }));
    await advance(5_000);
    expect(w.stored!.finishedAt).not.toBeNull();
    expect(w.round).toBe(0);
  });

  test('pengawas membuka lagi ujian yang sudah selesai', async () => {
    const { w, begin, advance } = world(tkaExam, 7);
    const client = await begin();
    client.update((a) => ({ ...a, finishedAt: client.now() }));
    await advance(5_000);
    Object.assign(w, { stored: { ...w.stored!, finishedAt: null }, round: w.round + 1 });
    await advance(20_000);
    expect(client.getState().saved!.attempt!.finishedAt).toBeNull();
  });

  test('diakhiri pengawas saat terputus: jawaban di gawai tetap menyusul, ditandai terlambat', async () => {
    const { w, begin, advance } = world(tkaExam, 8);
    const client = await begin();
    const [first] = allQuestions(toPaper(tkaExam));
    w.online = false;
    client.update((a) => ({ ...a, answers: { [first.id]: anyAnswer(first, 1) } }));
    await advance(5_000);
    Object.assign(w, { stored: { ...w.stored!, finishedAt: w.now, forced: true }, round: 1 });
    const end = w.now;
    await advance(120_000);
    w.online = true;
    await advance(20_000);
    expect(w.stored!.answers[first.id]).toEqual(anyAnswer(first, 1));
    expect(w.stored!.late).toEqual({ [first.id]: null });
    expect(w.stored!.finishedAt).toBe(end);
    expect(scoredAnswers(w.stored!, true)).toEqual({});
    expect(client.getState().saved!.attempt!.finishedAt).toBe(end);
  });

  test('gawai yang diganti berhenti mengirim dan tidak menghapus jawaban', async () => {
    const { w, begin, advance, release } = world(tkaExam, 4);
    const client = await begin();
    release();
    await advance(30_000);
    expect(client.getState().link).toBe('replaced');
    expect(client.getState().saved!.attempt).not.toBeNull();
    const { posts } = w;
    await advance(60_000);
    expect(w.posts).toBe(posts);
  });

  test('200 ujian di jaringan yang kacau: data server selalu sama dengan data gawai', async () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { w, begin, advance, reload, random } = world(snbtExam, seed);
      w.loss = 0.35;
      let client = await begin();
      const questions = (i: number) => snbtExam.sections[i].questions;
      while (client.getState().saved!.attempt!.finishedAt === null) {
        if (random() < 0.1) w.online = !w.online;
        if (random() < 0.05) client = await reload();
        client.update((a) => {
          const list = questions(a.sectionIndex);
          const q = list[Math.floor(random() * list.length)];
          return { ...a, currentQuestionId: q.id, answers: { ...a.answers, [q.id]: anyAnswer(q, Math.floor(random() * 5)) } };
        });
        await advance(random() * 45_000);
        client.update((a) => catchUp(a, snbtExam, client.now()));
      }
      w.online = true;
      w.loss = 0;
      await advance(60_000);
      const { attempt, rev, acked } = client.getState().saved!;
      expect(acked).toBe(rev);
      expect(progressOf(w.stored!).answers).toEqual(attempt!.answers);
      expect(w.stored!.finishedAt).not.toBeNull();
    }
  });
});
