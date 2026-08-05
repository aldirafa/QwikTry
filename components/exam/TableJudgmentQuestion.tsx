import { useMemo } from 'react';
import type { Answer, TableJudgmentQuestion as TableJudgmentQuestionType } from '@/lib/types';
import { Markdown } from '@/components/Markdown';
import { shuffleForQuestion } from '@/lib/shuffle';

export function TableJudgmentQuestion({
  question,
  answer,
  onChange,
  shuffleSeed,
}: {
  question: TableJudgmentQuestionType;
  answer: Extract<Answer, { type: 'table-judgment' }> | undefined;
  onChange: (answer: Answer) => void;
  shuffleSeed: number;
}) {
  const statements = useMemo(
    () => shuffleForQuestion(question.statements, shuffleSeed, question.id),
    [question, shuffleSeed],
  );
  const [positiveLabel, negativeLabel] = question.labels;
  const judgments = answer?.judgments ?? {};

  function setJudgment(statementId: string, value: boolean) {
    onChange({ type: 'table-judgment', judgments: { ...judgments, [statementId]: value } });
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-left">
            <th className="px-3 py-2 font-medium text-slate-600">Statement</th>
            <th className="w-20 px-2 py-2 text-center font-medium text-slate-600">{positiveLabel}</th>
            <th className="w-20 px-2 py-2 text-center font-medium text-slate-600">{negativeLabel}</th>
          </tr>
        </thead>
        <tbody>
          {statements.map((statement, index) => {
            const value = judgments[statement.id] ?? null;
            return (
              <tr key={statement.id} className={index % 2 === 1 ? 'bg-slate-50/50' : undefined}>
                <td className="px-3 py-2.5 text-slate-800">
                  <Markdown inline>{statement.text}</Markdown>
                </td>
                <td className="px-2 py-2.5 text-center">
                  <input
                    type="radio"
                    name={`${question.id}-${statement.id}`}
                    checked={value === true}
                    onChange={() => setJudgment(statement.id, true)}
                  />
                </td>
                <td className="px-2 py-2.5 text-center">
                  <input
                    type="radio"
                    name={`${question.id}-${statement.id}`}
                    checked={value === false}
                    onChange={() => setJudgment(statement.id, false)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
