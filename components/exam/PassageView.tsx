import type { Passage } from '@/lib/types';
import { Markdown } from '@/components/Markdown';

export function PassageView({ passage }: { passage: Passage }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold text-slate-900">{passage.title}</h2>
      {passage.image && (
        <figure className="mt-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={passage.image.src}
            alt={passage.image.alt}
            className="mx-auto max-w-full rounded-lg border border-slate-200"
          />
          {passage.image.caption && (
            <figcaption className="mt-1.5 text-center text-xs text-slate-500">
              {passage.image.caption}
            </figcaption>
          )}
        </figure>
      )}
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
        {passage.paragraphs.map((paragraph, index) => (
          <Markdown key={index}>{paragraph}</Markdown>
        ))}
      </div>
      {passage.source && (
        <p className="mt-4 text-xs text-slate-400">
          Source: <span className="underline decoration-dotted">{passage.source}</span>
        </p>
      )}
    </div>
  );
}
