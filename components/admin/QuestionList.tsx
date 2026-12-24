import { Markdown } from '@/components/Markdown';
import { keyText, QUESTION_TYPES } from '@/lib/exam';
import type { Question } from '@/lib/types';

/** Soal yang dikenali dari berkas atau teks, sebelum ditambahkan ke ujian. */
export function QuestionList({ questions, warnings }: { questions: Question[]; warnings: string[] }) {
  return (
    <>
      {warnings.length > 0 && (
        <div className="mt-4 rounded-lg bg-rose-wash px-4 py-3 text-sm">
          <p className="font-semibold">{warnings.length} hal perlu dicek. Bisa dibetulkan setelah ditambahkan.</p>
          <ul className="mt-1 max-h-32 list-disc space-y-1 overflow-y-auto pl-5">
            {warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      )}
      {questions.length > 0 && (
        <ol aria-label="Soal yang dikenali" className="mt-4 max-h-72 divide-y divide-line overflow-y-auto border-y border-line">
          {questions.map((q, i) => (
            <li key={q.id} className="py-2 text-sm">
              <div className="flex gap-3">
                <b className="w-6 shrink-0 text-right tabular-nums">{i + 1}</b>
                <div className="line-clamp-3 min-w-0 flex-1"><Markdown>{q.prompt}</Markdown></div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {q.image && <img src={q.image} alt="" className="size-12 shrink-0 rounded border border-line object-cover" />}
              </div>
              <p className="mt-1 pl-9 text-soft">
                {QUESTION_TYPES[q.type].label}, {keyText(q) ? `kunci ${keyText(q)}` : <span className="font-semibold text-rose-deep">belum ada kunci</span>}
                {q.passageId && ', memakai teks bacaan'}
              </p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
