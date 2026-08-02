import type { Answer, Question } from '@/lib/types';
import { SingleChoiceQuestion } from './SingleChoiceQuestion';
import { MultiChoiceQuestion } from './MultiChoiceQuestion';
import { TableJudgmentQuestion } from './TableJudgmentQuestion';

export function QuestionRenderer({
  question,
  answer,
  onChange,
}: {
  question: Question;
  answer: Answer | undefined;
  onChange: (answer: Answer) => void;
}) {
  return (
    <div id={`question-${question.id}`} className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3">
        <span className="text-sm font-semibold text-slate-500">Soal {question.number}</span>
        {question.context && (
          <div className="mt-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm italic text-slate-600">
            {question.context.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
            {question.contextSource && (
              <p className="text-xs not-italic text-slate-400">Sumber: {question.contextSource}</p>
            )}
          </div>
        )}
        <p className="mt-2 font-medium text-slate-900">{question.prompt}</p>
        <p className="mt-0.5 text-xs italic text-slate-400">{question.instruction}</p>
      </div>
      {question.type === 'single' && (
        <SingleChoiceQuestion
          question={question}
          answer={answer?.type === 'single' ? answer : undefined}
          onChange={onChange}
        />
      )}
      {question.type === 'mcma' && (
        <MultiChoiceQuestion
          question={question}
          answer={answer?.type === 'mcma' ? answer : undefined}
          onChange={onChange}
        />
      )}
      {question.type === 'table-judgment' && (
        <TableJudgmentQuestion
          question={question}
          answer={answer?.type === 'table-judgment' ? answer : undefined}
          onChange={onChange}
        />
      )}
    </div>
  );
}
