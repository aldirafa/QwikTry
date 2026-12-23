'use client';

import { useState } from 'react';
import { QuestionView } from '@/components/exam/QuestionView';
import { quizExam } from '@/lib/demo/exams/kuis';
import { isAnswered } from '@/lib/exam';
import { scoreQuestion } from '@/lib/scoring';
import type { Answer } from '@/lib/types';

const question = quizExam.sections[0].questions[2];

/** Satu soal sungguhan di halaman utama, dengan nilai langsung. */
export function TryQuestion() {
  const [answer, setAnswer] = useState<Answer | undefined>();
  return (
    <section aria-label="Coba satu soal" className="flex overflow-hidden rounded-2xl border border-rose-line bg-white">
      <div className="timing-marks w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 p-4 sm:p-6">
        <QuestionView question={question} answer={answer} onAnswer={setAnswer} seed={null} />
        <p role="status" className="mt-4 min-h-6 font-semibold">
          {isAnswered(question, answer) && `Nilaimu ${scoreQuestion(question, answer, true)} dari ${question.points} poin.`}
        </p>
      </div>
    </section>
  );
}
