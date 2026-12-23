import { Markdown } from '@/components/Markdown';
import { Figure } from '@/components/Figure';
import type { Passage } from '@/lib/types';

export function PassageView({ passage }: { passage: Passage }) {
  return (
    <article className="leading-relaxed">
      <h2 className="mb-3 text-[1.35em] leading-tight">{passage.title}</h2>
      {passage.image && (
        <div className="mb-4">
          <Figure src={passage.image} alt={passage.imageAlt} />
        </div>
      )}
      <Markdown>{passage.body}</Markdown>
      {passage.source && <p className="mt-4 text-[0.85em] text-soft">Sumber: {passage.source}</p>}
    </article>
  );
}
