import { useMemo } from 'react';
import type { Answer, SingleChoiceQuestion as SingleChoiceQuestionType } from '@/lib/types';
import { Markdown } from '@/components/Markdown';
import { ALPHABET, shuffleForQuestion } from '@/lib/shuffle';

export function SingleChoiceQuestion({
  question,
  answer,
  onChange,
  shuffleSeed,
}: {
  question: SingleChoiceQuestionType;
  answer: Extract<Answer, { type: 'single' }> | undefined;
  onChange: (answer: Answer) => void;
  shuffleSeed: number;
}) {
  const options = useMemo(
    () => shuffleForQuestion(question.options, shuffleSeed, question.id),
    [question, shuffleSeed],
  );

  return (
    <div className="space-y-2" role="radiogroup" aria-label={question.prompt}>
      {options.map((option, index) => {
        const checked = answer?.selectedOptionId === option.id;
        return (
          <label
            key={option.id}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${checked
                ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                : 'border-slate-200 hover:border-slate-300'
              }`}
          >
            <input
              type="radio"
              name={question.id}
              className="mt-0.5"
              checked={checked}
              onChange={() => onChange({ type: 'single', selectedOptionId: option.id })}
            />
            <span>
              <span className="font-semibold">{ALPHABET[index]}.</span>{' '}
              <Markdown inline>{option.text}</Markdown>
            </span>
          </label>
        );
      })}
    </div>
  );
}
