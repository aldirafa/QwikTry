/** Isi papan pengawas. Sengaja tidak memuat soal atau jawabannya, supaya aman dikirim ke pengawas. */
import { attemptStatus, sectionEndsAt, type AttemptStatus } from './attempt';
import { allQuestions, isAnswered } from './exam';
import { reportOf, type Score } from './scoring';
import type { Answers, Attempt, Exam, Participant } from './types';

/** Satu huruf per soal: `.` kosong, `x` terjawab, `?` ragu-ragu. */
export type Marks = string;

export interface BoardRow extends Participant {
  /** Hanya di versi sekolah. Kosong jika peserta belum masuk. */
  id?: string;
  status: AttemptStatus;
  marks: Marks;
  current: number | null;
  answered: number;
  flagged: number;
  leaves: number;
  endsAt: number | null;
  /** Kosong jika pengamatnya tidak berhak melihat nilai. */
  score: Score | null;
  sectionScores: number[];
  /** Nomor soal yang jawabannya tiba setelah waktu habis. */
  late: number[];
  lateRejected: boolean | null;
  /** Kode gawai baru yang menunggu izin. */
  moveCode: string | null;
}

export interface Board {
  id: string;
  name: string;
  examTitle: string;
  sectionTitles: string[];
  token: string;
  opensAt: number;
  closesAt: number;
  questionCount: number;
  rows: BoardRow[];
}

interface RowOptions {
  /** Jawaban yang dinilai, jika berbeda dari yang tersimpan. */
  scored?: Answers;
  withScore?: boolean;
}

export function boardRow(exam: Exam, participant: Participant, attempt: Attempt | undefined, now: number, { scored, withScore = true }: RowOptions = {}): BoardRow {
  const questions = allQuestions(exam);
  const flagged = new Set(attempt?.flagged);
  const answered = questions.map((q) => attempt !== undefined && isAnswered(q, attempt.answers[q.id]));
  const working = attempt?.finishedAt === null;
  const report = attempt && withScore ? reportOf(exam, scored ?? attempt.answers) : null;
  return {
    ...participant,
    status: attemptStatus(attempt, now),
    marks: questions.map((q, i) => (flagged.has(q.id) ? '?' : answered[i] ? 'x' : '.')).join(''),
    current: working ? questions.findIndex((q) => q.id === attempt.currentQuestionId) : null,
    answered: answered.filter(Boolean).length,
    flagged: flagged.size,
    leaves: attempt?.leaves ?? 0,
    endsAt: working ? sectionEndsAt(attempt, exam) : null,
    score: report?.score ?? null,
    sectionScores: report?.sections.map((s) => s.score.earned) ?? [],
    late: [],
    lateRejected: null,
    moveCode: null,
  };
}
