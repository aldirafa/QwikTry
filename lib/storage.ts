import type { AnswerMap, ExamPhase, StudentIdentity } from './types';

const STORAGE_KEY = 'cbt-exam-state-v1';

export interface PersistedState {
  version: 1;
  phase: ExamPhase;
  examId: string | null;
  identity: StudentIdentity | null;
  answers: AnswerMap;
  examEndAt: number | null;
  shuffleSeed: number | null;
}

export function loadState(): PersistedState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedState;
    if (parsed.version !== 1) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveState(state: PersistedState): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearState(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
}
