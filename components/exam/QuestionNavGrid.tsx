import type { AnswerMap, Question } from '@/lib/types';
import { isQuestionAnswered } from '@/lib/types';

export function QuestionNavGrid({
  questions,
  answers,
  currentPassageId,
  onJump,
}: {
  questions: Question[];
  answers: AnswerMap;
  currentPassageId: string;
  onJump: (question: Question) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {questions.map((question) => {
        const answered = isQuestionAnswered(question, answers[question.id]);
        const isCurrentPassage = question.passageId === currentPassageId;
        return (
          <button
            key={question.id}
            type="button"
            onClick={() => onJump(question)}
            className={`flex h-8 w-8 items-center justify-center rounded-md text-xs font-semibold transition ${
              isCurrentPassage ? 'ring-2 ring-offset-1 ring-slate-400' : ''
            } ${
              answered
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
            title={`Soal ${question.number}${answered ? ' (terjawab)' : ' (belum terjawab)'}`}
          >
            {question.number}
          </button>
        );
      })}
    </div>
  );
}
