import { describe, expect, test } from 'bun:test';
import { catchUp, closeSection, sectionEndsAt, startAttempt, attemptStatus, OFFLINE_AFTER } from '@/lib/attempt';
import { demoExams, demoSessions, DEMO_TOKENS, VISITOR } from '@/lib/demo/seed';
import { snbtExam } from '@/lib/demo/exams/snbt';
import { tkaExam } from '@/lib/demo/exams/tka';
import { simulateAttempts } from '@/lib/demo/simulate';
import { allQuestions, blankExam, examProblems } from '@/lib/exam';
import { parseExamFile, serializeExam } from '@/lib/exam-file';
import { boardRow } from '@/lib/board';
import { resultsCsv } from '@/lib/results-csv';
import { scoreExam, scoreQuestion } from '@/lib/scoring';
import { createToken, findSeat, parseRoster } from '@/lib/session';
import type { Answers, Exam, MultiQuestion } from '@/lib/types';

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;

function perfectAnswers(exam: Exam): Answers {
  return Object.fromEntries(
    allQuestions(exam).map((q) => {
      if (q.type === 'single') return [q.id, q.correctId];
      if (q.type === 'multi') return [q.id, q.correctIds];
      if (q.type === 'short') return [q.id, q.accepted[0]];
      return [q.id, Object.fromEntries(q.statements.map((s) => [s.id, s.answer]))];
    }),
  );
}

describe('soal bawaan', () => {
  test.each(demoExams.map((e) => [e.title, e] as const))('%s siap dipakai dan bisa bernilai 100', (_, exam) => {
    expect(examProblems(exam)).toEqual([]);
    expect(scoreExam(exam, perfectAnswers(exam)).percent).toBe(100);
    expect(scoreExam(exam, {}).earned).toBe(0);
    const ids = allQuestions(exam).map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('penilaian', () => {
  const multi: MultiQuestion = {
    id: 'q', type: 'multi', prompt: 'x', points: 2, correctIds: ['a', 'b'],
    options: ['a', 'b', 'c', 'd'].map((id) => ({ id, text: id })),
  };

  test('pilihan salah mengurangi nilai soal kompleks', () => {
    expect(scoreQuestion(multi, ['a'], true)).toBe(1);
    expect(scoreQuestion(multi, ['a', 'b', 'c'], true)).toBe(1);
    expect(scoreQuestion(multi, ['a', 'b', 'c', 'd'], true)).toBe(0);
  });

  test('tanpa nilai sebagian, harus benar semua', () => {
    expect(scoreQuestion(multi, ['a'], false)).toBe(0);
    expect(scoreQuestion(multi, ['b', 'a'], false)).toBe(2);
  });

  test('isian mengabaikan huruf besar, spasi, dan koma desimal', () => {
    const short = { id: 's', type: 'short', prompt: 'x', points: 1, accepted: ['4.8', 'Asimilasi Budaya'] } as const;
    const question = { ...short, accepted: [...short.accepted] };
    expect(scoreQuestion(question, ' 4,8 ', true)).toBe(1);
    expect(scoreQuestion(question, 'asimilasi  budaya', true)).toBe(1);
    expect(scoreQuestion(question, '', true)).toBe(0);
  });
});

describe('waktu pengerjaan', () => {
  const session = demoSessions(NOW)[1];
  const attempt = startAttempt(session, VISITOR, NOW, 1);

  test('subtes berpindah sendiri saat waktunya habis', () => {
    const moved = catchUp(attempt, snbtExam, NOW + 5 * MINUTE);
    expect(moved.sectionIndex).toBe(1);
    expect(moved.currentQuestionId).toBe('lbe-1');
    expect(moved.sectionStartedAt).toBe(NOW + 5 * MINUTE);
  });

  test('HP mati lama: semua subtes ditutup pada waktunya', () => {
    const done = catchUp(attempt, snbtExam, NOW + 60 * MINUTE);
    expect(done.finishedAt).toBe(NOW + 19 * MINUTE);
  });

  test('tambahan waktu hanya untuk subtes yang berjalan', () => {
    const extended = { ...attempt, extraMinutes: 5 };
    expect(sectionEndsAt(extended, snbtExam)).toBe(NOW + 10 * MINUTE);
    expect(closeSection(extended, snbtExam, NOW).extraMinutes).toBe(0);
  });

  test('status peserta', () => {
    expect(attemptStatus(undefined, NOW)).toBe('absent');
    expect(attemptStatus(attempt, NOW)).toBe('working');
    expect(attemptStatus(attempt, NOW + OFFLINE_AFTER + 1)).toBe('offline');
    expect(attemptStatus({ ...attempt, away: true }, NOW)).toBe('away');
  });
});

describe('token dan daftar peserta', () => {
  const sessions = demoSessions(NOW);

  test('token hanya berlaku pada jadwalnya dan untuk peserta terdaftar', () => {
    expect(findSeat(sessions, 'melati ', VISITOR.number, NOW)).toMatchObject({ ok: true, participant: VISITOR });
    expect(findSeat(sessions, DEMO_TOKENS.tka, '99-999', NOW).ok).toBe(false);
    expect(findSeat(sessions, 'SALAH1', VISITOR.number, NOW).ok).toBe(false);
    expect(findSeat(sessions, DEMO_TOKENS.tka, VISITOR.number, NOW - 60 * MINUTE).ok).toBe(false);
    expect(findSeat(sessions, DEMO_TOKENS.tka, VISITOR.number, NOW + 9 * 60 * MINUTE).ok).toBe(false);
  });

  test('sesi tanpa daftar peserta menerima nama', () => {
    expect(findSeat(sessions, DEMO_TOKENS.quiz, 'Budi', NOW)).toMatchObject({ ok: true, participant: { name: 'Budi' } });
  });

  test('token tidak memakai karakter yang mirip', () => {
    for (let i = 0; i < 200; i++) expect(createToken()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });

  test('daftar peserta dari Excel maupun ketikan', () => {
    expect(parseRoster('01\tAni\n02, Budi Santoso\n\n01;Cici')).toEqual({
      roster: [{ number: '01', name: 'Ani' }, { number: '02', name: 'Budi Santoso' }],
      duplicates: ['01'],
    });
  });
});

describe('berkas dan ekspor', () => {
  test('ujian bisa diekspor lalu diimpor lagi', () => {
    for (const exam of demoExams) {
      const copy = parseExamFile(serializeExam(exam));
      expect(copy.id).not.toBe(exam.id);
      expect({ ...copy, id: exam.id }).toEqual(exam);
    }
  });

  test('menolak berkas asing dan gambar dari alamat luar', () => {
    expect(() => parseExamFile('halo')).toThrow();
    expect(() => parseExamFile('{"format":"qwiktry-exam","exam":{}}')).toThrow();
    const exam = structuredClone(tkaExam);
    exam.sections[0].questions[0].image = 'https://contoh.id/pelacak.png';
    expect(() => parseExamFile(serializeExam(exam))).toThrow();
    const other = structuredClone(tkaExam);
    other.passages[0].image = 'https://contoh.id/pelacak.png';
    expect(() => parseExamFile(serializeExam(other))).toThrow();
  });

  test('CSV mencegah nama dijalankan sebagai rumus', () => {
    expect(resultsCsv(['Bagian 1'], [boardRow(tkaExam, { number: '1', name: '=1+1' }, undefined, NOW)])).toContain(`"'=1+1"`);
  });

  test('ujian kosong belum bisa dibuka', () => {
    expect(examProblems(blankExam())).toEqual(['Bagian 1 belum punya soal.']);
  });
});

test('peserta simulasi bergerak maju dan akhirnya selesai', () => {
  const session = demoSessions(NOW)[0];
  const count = (at: number) =>
    simulateAttempts(session, at).reduce((sum, a) => sum + Object.keys(a.answers).length, 0);
  expect(count(NOW)).toBeGreaterThan(10);
  expect(count(NOW + 2 * MINUTE)).toBeGreaterThan(count(NOW));
  const end = simulateAttempts(session, NOW + 60 * MINUTE);
  expect(end).toHaveLength(23);
  expect(end.every((a) => a.finishedAt !== null)).toBe(true);
});
