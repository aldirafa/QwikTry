'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Answer, AnswerMap, ExamConfig, ExamPhase, StudentIdentity } from '@/lib/types';
import { emptyAnswerFor } from '@/lib/types';
import { clearState, loadState, saveState } from '@/lib/storage';

interface ExamStateValue {
  phase: ExamPhase;
  activeExam: ExamConfig | null;
  identity: StudentIdentity | null;
  answers: AnswerMap;
  examEndAt: number | null;
  startExam: (examId: string, identity: StudentIdentity) => void;
  setAnswer: (questionId: string, answer: Answer) => void;
  submit: () => void;
  startNewTest: () => void;
}

const ExamStateContext = createContext<ExamStateValue | null>(null);

export function ExamStateProvider({
  examPackages,
  children,
}: {
  examPackages: ExamConfig[];
  children: ReactNode;
}) {
  const [phase, setPhase] = useState<ExamPhase>('identity');
  const [examId, setExamId] = useState<string | null>(null);
  const [identity, setIdentity] = useState<StudentIdentity | null>(null);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [examEndAt, setExamEndAt] = useState<number | null>(null);
  const hasSubmittedRef = useRef(false);
  const hydratedRef = useRef(false);

  const activeExam = useMemo(
    () => examPackages.find((exam) => exam.id === examId) ?? null,
    [examPackages, examId],
  );

  // Hydrate from localStorage on mount (client-only).
  useEffect(() => {
    const persisted = loadState();
    if (persisted) {
      const isExpired = persisted.examEndAt !== null && persisted.examEndAt <= Date.now();
      const examStillExists = persisted.examId
        ? examPackages.some((exam) => exam.id === persisted.examId)
        : false;
      const resolvedPhase: ExamPhase =
        !examStillExists && persisted.phase !== 'identity'
          ? 'identity'
          : persisted.phase === 'in-progress' && isExpired
            ? 'submitted'
            : persisted.phase;
      setPhase(resolvedPhase);
      setExamId(examStillExists ? persisted.examId : null);
      setIdentity(persisted.identity);
      setAnswers(persisted.answers);
      setExamEndAt(persisted.examEndAt);
      hasSubmittedRef.current = resolvedPhase === 'submitted';
    }
    hydratedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist on every change (skip the very first render before hydration runs).
  useEffect(() => {
    if (!hydratedRef.current) return;
    saveState({ version: 1, phase, examId, identity, answers, examEndAt });
  }, [phase, examId, identity, answers, examEndAt]);

  const startExam = useCallback(
    (newExamId: string, newIdentity: StudentIdentity) => {
      const exam = examPackages.find((e) => e.id === newExamId);
      if (!exam) return;
      const initialAnswers: AnswerMap = {};
      for (const q of exam.questions) initialAnswers[q.id] = emptyAnswerFor(q);
      hasSubmittedRef.current = false;
      setExamId(newExamId);
      setIdentity(newIdentity);
      setAnswers(initialAnswers);
      setExamEndAt(Date.now() + exam.durationMinutes * 60_000);
      setPhase('in-progress');
    },
    [examPackages],
  );

  const setAnswer = useCallback((questionId: string, answer: Answer) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  }, []);

  const submit = useCallback(() => {
    if (hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;
    setPhase('submitted');
  }, []);

  const startNewTest = useCallback(() => {
    clearState();
    hasSubmittedRef.current = false;
    setPhase('identity');
    setExamId(null);
    setIdentity(null);
    setAnswers({});
    setExamEndAt(null);
  }, []);

  const value = useMemo(
    () => ({
      phase,
      activeExam,
      identity,
      answers,
      examEndAt,
      startExam,
      setAnswer,
      submit,
      startNewTest,
    }),
    [phase, activeExam, identity, answers, examEndAt, startExam, setAnswer, submit, startNewTest],
  );

  return <ExamStateContext.Provider value={value}>{children}</ExamStateContext.Provider>;
}

export function useExamState(): ExamStateValue {
  const ctx = useContext(ExamStateContext);
  if (!ctx) throw new Error('useExamState must be used within an ExamStateProvider');
  return ctx;
}
