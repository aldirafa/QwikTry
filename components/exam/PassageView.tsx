import { Markdown } from '@/components/Markdown';
import type { Passage } from '@/lib/types';

export function PassageView({ passage }: { passage: Passage }) {
  return (
    <article className="leading-relaxed">
      <h2 className="mb-3 text-[1.35em] leading-tight">{passage.title}</h2>
      <Markdown>{passage.body}</Markdown>
      {passage.source && <p className="mt-4 text-[0.85em] text-soft">Sumber: {passage.source}</p>}
    </article>
  );
}
