import type { Answer, MultiChoiceQuestion as MultiChoiceQuestionType } from '@/lib/types';
import { Markdown } from '@/components/Markdown';

export function MultiChoiceQuestion({
  question,
  answer,
  onChange,
}: {
  question: MultiChoiceQuestionType;
  answer: Extract<Answer, { type: 'mcma' }> | undefined;
  onChange: (answer: Answer) => void;
}) {
  const selectedIds = answer?.selectedOptionIds ?? [];

  function toggle(optionId: (typeof question.options)[number]['id']) {
    const next = selectedIds.includes(optionId)
      ? selectedIds.filter((id) => id !== optionId)
      : [...selectedIds, optionId];
    onChange({ type: 'mcma', selectedOptionIds: next });
  }

  return (
    <div className="space-y-2">
      {question.options.map((option) => {
        const checked = selectedIds.includes(option.id);
        return (
          <label
            key={option.id}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${
              checked
                ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <input
              type="checkbox"
              className="mt-0.5"
              checked={checked}
              onChange={() => toggle(option.id)}
            />
            <span>
              <span className="font-semibold">{option.id}.</span>{' '}
              <Markdown inline>{option.text}</Markdown>
            </span>
          </label>
        );
      })}
    </div>
  );
}
