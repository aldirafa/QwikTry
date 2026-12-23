import ReactMarkdown, { type Components } from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';

const block: Components = {
  p: ({ children }) => <p className="mb-[0.8em] last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-[0.8em] list-disc space-y-1 pl-6 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-[0.8em] list-decimal space-y-1 pl-6 last:mb-0">{children}</ol>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noreferrer" className="underline">
      {children}
    </a>
  ),
  // Gambar punya kolom sendiri di setiap soal. Tautan gambar luar tidak dimuat.
  img: ({ alt }) => <span className="text-soft">[Gambar: {alt}]</span>,
  table: ({ children }) => (
    <div className="mb-[0.8em] overflow-x-auto">
      <table className="w-full border-collapse text-[0.92em]">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-line bg-canvas px-2 py-1.5 text-left align-bottom">{children}</th>,
  td: ({ children }) => <td className="border border-line px-2 py-1.5 align-top">{children}</td>,
};

const inlineOnly: Components = { ...block, p: ({ children }) => <>{children}</> };

export function Markdown({ children, inline = false }: { children: string; inline?: boolean }) {
  const Wrapper = inline ? 'span' : 'div';
  return (
    <Wrapper>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]} components={inline ? inlineOnly : block}>
        {children}
      </ReactMarkdown>
    </Wrapper>
  );
}
