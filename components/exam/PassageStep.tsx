import type { Answer, AnswerMap, Passage, Question } from '@/lib/types';
import { PassageView } from './PassageView';
import { QuestionRenderer } from './QuestionRenderer';

export function PassageStep({
  passage,
  questions,
  answers,
  onAnswerChange,
}: {
  passage: Passage;
  questions: Question[];
  answers: AnswerMap;
  onAnswerChange: (questionId: string, answer: Answer) => void;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <div className="lg:sticky lg:top-24">
        <PassageView passage={passage} />
      </div>
      <div className="space-y-4">
        {questions.map((question) => (
          <QuestionRenderer
            key={question.id}
            question={question}
            answer={answers[question.id]}
            onChange={(answer) => onAnswerChange(question.id, answer)}
          />
        ))}
      </div>
    </div>
  );
}
