import { JUDGMENT_LABELS } from '@/lib/types';
import type { QuestionResult } from '@/lib/scoring';

function Badge({ correct }: { correct: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        correct ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
      }`}
    >
      {correct ? 'Benar' : 'Salah'}
    </span>
  );
}

export function QuestionReviewItem({ result }: { result: QuestionResult }) {
  const { question, answer, correct } = result;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-sm font-semibold text-slate-500">Soal {question.number}</span>
          <p className="mt-0.5 font-medium text-slate-900">{question.prompt}</p>
        </div>
        <Badge correct={correct} />
      </div>

      {question.type === 'single' && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {question.options.map((option) => {
            const isCorrectOption = option.id === question.correctOptionId;
            const isStudentPick = answer?.type === 'single' && answer.selectedOptionId === option.id;
            return (
              <li
                key={option.id}
                className={`rounded-lg border px-3 py-1.5 ${
                  isCorrectOption
                    ? 'border-emerald-300 bg-emerald-50'
                    : isStudentPick
                      ? 'border-red-300 bg-red-50'
                      : 'border-slate-200'
                }`}
              >
                <span className="font-semibold">{option.id}.</span> {option.text}
                {isCorrectOption && <span className="ml-2 text-xs text-emerald-700">(kunci jawaban)</span>}
                {isStudentPick && !isCorrectOption && (
                  <span className="ml-2 text-xs text-red-700">(jawabanmu)</span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {question.type === 'mcma' && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {question.options.map((option) => {
            const isCorrectOption = question.correctOptionIds.includes(option.id);
            const isStudentPick =
              answer?.type === 'mcma' && answer.selectedOptionIds.includes(option.id);
            return (
              <li
                key={option.id}
                className={`rounded-lg border px-3 py-1.5 ${
                  isCorrectOption
                    ? 'border-emerald-300 bg-emerald-50'
                    : isStudentPick
                      ? 'border-red-300 bg-red-50'
                      : 'border-slate-200'
                }`}
              >
                <span className="font-semibold">{option.id}.</span> {option.text}
                {isCorrectOption && <span className="ml-2 text-xs text-emerald-700">(kunci jawaban)</span>}
                {isStudentPick && !isCorrectOption && (
                  <span className="ml-2 text-xs text-red-700">(jawabanmu)</span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {question.type === 'table-judgment' && (
        <div className="mt-3 overflow-hidden rounded-lg border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left">
                <th className="px-3 py-2 font-medium text-slate-600">Statement</th>
                <th className="w-28 px-2 py-2 text-center font-medium text-slate-600">Jawabanmu</th>
                <th className="w-28 px-2 py-2 text-center font-medium text-slate-600">Kunci</th>
              </tr>
            </thead>
            <tbody>
              {question.statements.map((statement, index) => {
                const [positiveLabel, negativeLabel] = JUDGMENT_LABELS[question.labelKind];
                const studentValue =
                  answer?.type === 'table-judgment' ? (answer.judgments[statement.id] ?? null) : null;
                const correctValue = question.correctJudgments[statement.id];
                const rowMatches = studentValue === correctValue;
                return (
                  <tr key={statement.id} className={index % 2 === 1 ? 'bg-slate-50/50' : undefined}>
                    <td className="px-3 py-2 text-slate-800">{statement.text}</td>
                    <td
                      className={`px-2 py-2 text-center font-medium ${
                        rowMatches ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {studentValue === null ? '—' : studentValue ? positiveLabel : negativeLabel}
                    </td>
                    <td className="px-2 py-2 text-center font-medium text-slate-700">
                      {correctValue ? positiveLabel : negativeLabel}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
