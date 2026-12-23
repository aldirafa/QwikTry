'use client';

import { useState } from 'react';
import { QuestionView } from '@/components/exam/QuestionView';
import { ScanLine } from '@/components/ui';
import { quizExam } from '@/lib/demo/exams/kuis';
import { scoreQuestion } from '@/lib/scoring';
import type { Answer } from '@/lib/types';

const question = quizExam.sections[0].questions[2];

/** Satu soal sungguhan di halaman utama, dengan nilai langsung. */
export function TryQuestion() {
  const [answer, setAnswer] = useState<Answer | undefined>();
  const complete = question.type === 'judgment' && typeof answer === 'object' && question.statements.every((s) => s.id in answer);
  return (
    <section aria-label="Coba satu soal" className="relative flex overflow-hidden rounded-2xl border border-rose-line bg-white">
      {complete && <ScanLine key={JSON.stringify(answer)} />}
      <div className="timing-marks animate-print w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 p-4 sm:p-6">
        <QuestionView question={question} answer={answer} onAnswer={setAnswer} seed={null} />
        <p role="status" className="mt-4 min-h-6 font-semibold">
          {complete ? (
            <span key={JSON.stringify(answer)} className="inline-block animate-score">
              Nilaimu {scoreQuestion(question, answer, true)} dari {question.points} poin.
            </span>
          ) : (
            <span className="font-normal text-soft">Jawab semua baris untuk melihat nilaimu.</span>
          )}
        </p>
      </div>
    </section>
  );
}
