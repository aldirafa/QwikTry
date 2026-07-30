'use client';

import { useEffect, useRef, useState } from 'react';
import type { ExamConfig, Question } from '@/lib/types';
import { isQuestionAnswered } from '@/lib/types';
import { useExamState } from '@/hooks/useExamState';
import { Timer } from './Timer';
import { PassageStep } from './PassageStep';
import { QuestionNavGrid } from './QuestionNavGrid';

export function ExamShell({ exam }: { exam: ExamConfig }) {
  const { identity, answers, setAnswer, submit } = useExamState();
  const [currentIndex, setCurrentIndex] = useState(0);
  const pendingScrollRef = useRef<string | null>(null);

  const currentPassage = exam.passages[currentIndex];
  const questionsByPassage = (passageId: string) =>
    exam.questions.filter((q) => q.passageId === passageId).sort((a, b) => a.number - b.number);

  const isLastStep = currentIndex === exam.passages.length - 1;
  const unansweredCount = exam.questions.filter((q) => !isQuestionAnswered(q, answers[q.id])).length;

  function scrollToQuestion(id: string) {
    document.getElementById(`question-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function goToPassageIndex(index: number) {
    setCurrentIndex(index);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function handleJump(question: Question) {
    const passageIndex = exam.passages.findIndex((p) => p.id === question.passageId);
    if (passageIndex !== currentIndex) {
      pendingScrollRef.current = question.id;
      setCurrentIndex(passageIndex);
    } else {
      scrollToQuestion(question.id);
    }
  }

  // After the passage index changes because of a jump, scroll to the target question.
  useEffect(() => {
    if (!pendingScrollRef.current) return;
    const id = pendingScrollRef.current;
    pendingScrollRef.current = null;
    requestAnimationFrame(() => scrollToQuestion(id));
  }, [currentIndex]);

  function handleSubmit() {
    if (unansweredCount > 0) {
      const ok = window.confirm(
        `Masih ada ${unansweredCount} soal yang belum dijawab. Yakin ingin submit sekarang?`,
      );
      if (!ok) return;
    }
    submit();
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">{identity?.name}</p>
            <p className="text-xs text-slate-500">{identity?.kelas}</p>
          </div>
          <Timer />
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-3">
          <QuestionNavGrid
            questions={exam.questions}
            answers={answers}
            currentPassageId={currentPassage.id}
            onJump={handleJump}
          />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <p className="mb-3 text-sm font-medium text-slate-500">
          Bacaan {currentIndex + 1} dari {exam.passages.length}
        </p>
        <PassageStep
          passage={currentPassage}
          questions={questionsByPassage(currentPassage.id)}
          answers={answers}
          onAnswerChange={setAnswer}
        />
      </main>

      <footer className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => goToPassageIndex(currentIndex - 1)}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"
          >
            Sebelumnya
          </button>
          {isLastStep ? (
            <button
              type="button"
              onClick={handleSubmit}
              className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Submit
            </button>
          ) : (
            <button
              type="button"
              onClick={() => goToPassageIndex(currentIndex + 1)}
              className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Selanjutnya
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
