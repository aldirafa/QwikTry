'use client';

import type { ExamConfig } from '@/lib/types';
import { scoreExam } from '@/lib/scoring';
import { useExamState } from '@/hooks/useExamState';
import { ScoreSummary } from './ScoreSummary';
import { QuestionReviewItem } from './QuestionReviewItem';

export function ResultScreen({ exam }: { exam: ExamConfig }) {
  const { identity, answers, startNewTest, shuffleSeed } = useExamState();
  const score = scoreExam(exam.questions, answers);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-4">
        <ScoreSummary exam={exam} identity={identity} score={score} onStartNewTest={startNewTest} />
        <div className="space-y-3">
          {score.results.map((result) => (
            <QuestionReviewItem key={result.question.id} result={result} shuffleSeed={shuffleSeed} />
          ))}
        </div>
      </div>
    </div>
  );
}
