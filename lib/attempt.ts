import { isAnswered } from './exam';
import type { Attempt, ExamSession, Paper, Participant } from './types';

const MINUTE = 60_000;
/** Lewat dari ini tanpa kabar, peserta dianggap terputus. */
export const OFFLINE_AFTER = 20_000;

export function startAttempt(session: Pick<ExamSession, 'id'> & { exam: Paper }, participant: Participant, now: number, seed: number): Attempt {
  return {
    sessionId: session.id,
    participant,
    seed,
    startedAt: now,
    sectionIndex: 0,
    sectionStartedAt: now,
    extraMinutes: 0,
    currentQuestionId: session.exam.sections[0].questions[0].id,
    answers: {},
    flagged: [],
    leaves: 0,
    away: false,
    lastSeenAt: now,
    finishedAt: null,
  };
}

export function sectionEndsAt(attempt: Attempt, exam: Paper): number {
  return attempt.sectionStartedAt + (exam.sections[attempt.sectionIndex].minutes + attempt.extraMinutes) * MINUTE;
}

/** Sisa waktu bagian ini. Dibatasi durasinya, karena jam tampilan bisa tertinggal sampai satu detik. */
export function remainingMs(attempt: Attempt, exam: Paper, now: number): number {
  return sectionEndsAt(attempt, exam) - Math.max(now, attempt.sectionStartedAt);
}

/** Tutup bagian yang sedang berjalan: lanjut ke bagian berikutnya, atau selesai bila ini yang terakhir. */
export function closeSection(attempt: Attempt, exam: Paper, at: number): Attempt {
  const next = exam.sections[attempt.sectionIndex + 1];
  if (!next) return { ...attempt, finishedAt: at, away: false };
  return {
    ...attempt,
    sectionIndex: attempt.sectionIndex + 1,
    sectionStartedAt: at,
    extraMinutes: 0,
    currentQuestionId: next.questions[0].id,
  };
}

/** Majukan peserta melewati semua bagian yang waktunya habis, termasuk saat HP-nya mati. */
export function catchUp(attempt: Attempt, exam: Paper, now: number): Attempt {
  let current = attempt;
  while (current.finishedAt === null && now >= sectionEndsAt(current, exam)) {
    current = closeSection(current, exam, sectionEndsAt(current, exam));
  }
  return current;
}

export type AttemptStatus = 'absent' | 'ready' | 'working' | 'away' | 'offline' | 'finished';

export const STATUS_LABELS: Record<AttemptStatus, string> = {
  absent: 'Belum masuk',
  ready: 'Bersiap',
  working: 'Mengerjakan',
  away: 'Keluar halaman',
  offline: 'Terputus',
  finished: 'Selesai',
};

export function attemptStatus(attempt: Attempt | undefined, now: number): AttemptStatus {
  if (!attempt) return 'absent';
  if (attempt.finishedAt !== null) return 'finished';
  if (attempt.away) return 'away';
  return now - attempt.lastSeenAt > OFFLINE_AFTER ? 'offline' : 'working';
}

export function answeredCount(attempt: Attempt, exam: Paper): number {
  return exam.sections.reduce(
    (sum, section) => sum + section.questions.filter((q) => isAnswered(q, attempt.answers[q.id])).length,
    0,
  );
}

export function formatClock(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, '0');
  const rest = `${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
  return seconds >= 3600 ? `${pad(Math.floor(seconds / 3600))}:${rest}` : rest;
}
