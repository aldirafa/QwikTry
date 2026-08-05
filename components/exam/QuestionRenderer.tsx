import type { Answer, Question } from '@/lib/types';
import { Markdown } from '@/components/Markdown';
import { SingleChoiceQuestion } from './SingleChoiceQuestion';
import { MultiChoiceQuestion } from './MultiChoiceQuestion';
import { TableJudgmentQuestion } from './TableJudgmentQuestion';

export function QuestionRenderer({
  question,
  answer,
  onChange,
  shuffleSeed,
}: {
  question: Question;
  answer: Answer | undefined;
  onChange: (answer: Answer) => void;
  shuffleSeed: number;
}) {
  return (
    <div id={`question-${question.id}`} className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3">
        <span className="text-sm font-semibold text-slate-500">Soal {question.number}</span>
        {question.context && (
          <div className="my-4 space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-3 italic text-slate-600">
            {question.context.map((paragraph, index) => (
              <Markdown key={index}>{paragraph}</Markdown>
            ))}
            {question.contextSource && (
              <p className="text-xs not-italic text-slate-400">Sumber: {question.contextSource}</p>
            )}
          </div>
        )}
        <div className="mt-2 font-medium text-slate-900">
          <Markdown>{question.prompt}</Markdown>
        </div>
        <p className="mt-0.5 text-xs italic text-slate-400">{question.instruction}</p>
      </div>
      {question.type === 'single' && (
        <SingleChoiceQuestion
          question={question}
          answer={answer?.type === 'single' ? answer : undefined}
          onChange={onChange}
          shuffleSeed={shuffleSeed}
        />
      )}
      {question.type === 'mcma' && (
        <MultiChoiceQuestion
          question={question}
          answer={answer?.type === 'mcma' ? answer : undefined}
          onChange={onChange}
          shuffleSeed={shuffleSeed}
        />
      )}
      {question.type === 'table-judgment' && (
        <TableJudgmentQuestion
          question={question}
          answer={answer?.type === 'table-judgment' ? answer : undefined}
          onChange={onChange}
          shuffleSeed={shuffleSeed}
        />
      )}
    </div>
  );
}
