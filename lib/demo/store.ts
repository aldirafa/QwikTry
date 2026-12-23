/**
 * Penyimpanan demo: semua data tinggal di localStorage browser ini.
 * Perubahan dari tab lain masuk lewat event `storage`, jadi papan pengawas
 * ikut bergerak saat ujian dikerjakan di tab sebelah.
 *
 * Tahap 2 mengganti modul ini dengan API server. Komponen hanya memakai
 * fungsi yang diekspor di sini, tidak pernah menyentuh localStorage langsung.
 */
import type { Attempt, Exam, ExamSession, Participant } from '@/lib/types';
import { demoExams, demoSessions, SIMULATED, VISITOR } from './seed';
import { simulateAttempts } from './simulate';

interface Content {
  exams: Exam[];
  sessions: ExamSession[];
}

export interface DemoState extends Content {
  attempts: Attempt[];
}

const CONTENT_KEY = 'qwiktry-demo-content-v1';
// Dipisah karena berubah setiap beberapa detik, sedangkan ujian bisa besar (gambar).
const ATTEMPTS_KEY = 'qwiktry-demo-attempts-v1';

const listeners = new Set<() => void>();
let snapshot: DemoState | null = null;

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

function initialContent(): Content {
  const now = Date.now();
  return { exams: demoExams, sessions: demoSessions(now) };
}

function load(): DemoState {
  const now = Date.now();
  let content = read<Content>(CONTENT_KEY);
  if (!content) {
    content = initialContent();
    localStorage.setItem(CONTENT_KEY, JSON.stringify(content));
  } else if (content.sessions.some((s) => s.id.startsWith('sesi-') && s.closesAt <= now)) {
    // Sesi bawaan dibuka lagi saat demo dikunjungi di hari lain.
    const fresh = demoSessions(now);
    content = { ...content, sessions: content.sessions.map((s) => fresh.find((f) => f.id === s.id) ?? s) };
    localStorage.setItem(CONTENT_KEY, JSON.stringify(content));
  }
  return { ...content, attempts: read<Attempt[]>(ATTEMPTS_KEY) ?? [] };
}

export function getState(): DemoState {
  return (snapshot ??= load());
}

export function subscribe(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== CONTENT_KEY && event.key !== ATTEMPTS_KEY) return;
    snapshot = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** Selalu mulai dari isi localStorage terbaru supaya tab lain tidak tertimpa. */
function write(key: string, change: (state: DemoState) => unknown): void {
  const value = change(load());
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error('Penyimpanan browser penuh. Kecilkan atau hapus gambar, lalu coba lagi.');
  } finally {
    snapshot = null;
    listeners.forEach((listener) => listener());
  }
}

function writeContent(change: (content: Content) => Content): void {
  write(CONTENT_KEY, ({ exams, sessions }) => change({ exams, sessions }));
}

const upsert = <T,>(items: T[], item: T, same: (other: T) => boolean) =>
  items.some(same) ? items.map((other) => (same(other) ? item : other)) : [...items, item];

export function saveExam(exam: Exam): void {
  writeContent((c) => ({ ...c, exams: upsert(c.exams, exam, (e) => e.id === exam.id) }));
}

export function deleteExam(id: string): void {
  writeContent((c) => ({ ...c, exams: c.exams.filter((e) => e.id !== id) }));
}

export function saveSession(session: ExamSession): void {
  writeContent((c) => ({ ...c, sessions: upsert(c.sessions, session, (s) => s.id === session.id) }));
}

export const isSimulated = (session: ExamSession, number: string) =>
  session.simulatedSince !== undefined && SIMULATED.some((p) => p.number === number);

export function findAttempt(state: DemoState, sessionId: string, number: string): Attempt | undefined {
  return state.attempts.find((a) => a.sessionId === sessionId && a.participant.number === number);
}

export function createAttempt(attempt: Attempt): void {
  write(ATTEMPTS_KEY, ({ attempts }) =>
    upsert(attempts, attempt, (a) => a.sessionId === attempt.sessionId && a.participant.number === attempt.participant.number),
  );
}

export function updateAttempt(sessionId: string, number: string, change: (attempt: Attempt) => Attempt): void {
  write(ATTEMPTS_KEY, ({ attempts }) =>
    attempts.map((a) => (a.sessionId === sessionId && a.participant.number === number ? change(a) : a)),
  );
}

export function deleteAttempt(sessionId: string, number: string): void {
  write(ATTEMPTS_KEY, ({ attempts }) =>
    attempts.filter((a) => !(a.sessionId === sessionId && a.participant.number === number)),
  );
}

export interface Row {
  participant: Participant;
  attempt?: Attempt;
}

/** Semua peserta satu sesi: yang nyata dari browser ini, ditambah peserta simulasi. */
export function sessionRows(state: DemoState, session: ExamSession, now: number): Row[] {
  const stored = state.attempts.filter((a) => a.sessionId === session.id);
  const simulated = simulateAttempts(session, now);
  const attemptOf = (number: string): Attempt | undefined => {
    const real = stored.find((a) => a.participant.number === number);
    const fake = simulated.find((a) => a.participant.number === number);
    if (!fake || !real || real.finishedAt !== null) return real ?? fake;
    return { ...fake, extraMinutes: real.extraMinutes };
  };
  const participants = session.roster.length > 0 ? session.roster : stored.map((a) => a.participant);
  return participants.map((participant) => ({ participant, attempt: attemptOf(participant.number) }));
}

/** Tindakan pengawas. Peserta simulasi baru disimpan saat pertama kali ditindak. */
export function superviseAttempt(attempt: Attempt, change: (attempt: Attempt) => Attempt): void {
  if (!findAttempt(getState(), attempt.sessionId, attempt.participant.number)) createAttempt(attempt);
  updateAttempt(attempt.sessionId, attempt.participant.number, change);
}

export function restartSimulation(session: ExamSession): void {
  write(ATTEMPTS_KEY, ({ attempts }) =>
    attempts.filter((a) => a.sessionId !== session.id || a.participant.number === VISITOR.number),
  );
  saveSession({ ...session, simulatedSince: Date.now() - 5_000 });
}

export function resetDemo(): void {
  localStorage.removeItem(ATTEMPTS_KEY);
  writeContent(initialContent);
}
