'use client';

import { useState } from 'react';
import { Dialog } from './ui';

/** Gambar selalu tampil utuh. Ketuk untuk memperbesar dan menggesernya. */
export function Figure({ src, alt }: { src: string; alt?: string }) {
  const [zoomed, setZoomed] = useState(false);
  const text = alt || 'Gambar soal';
  // Gambar berasal dari data URL, jadi next/image tidak berguna di sini.
  /* eslint-disable @next/next/no-img-element */
  return (
    <>
      <button type="button" onClick={() => setZoomed(true)} aria-label={`Perbesar gambar: ${text}`} className="block max-w-full cursor-zoom-in">
        <img src={src} alt={text} className="max-h-96 max-w-full rounded-lg border border-line" />
        <span className="mt-1 block text-left text-[0.85em] text-soft">Ketuk gambar untuk memperbesar</span>
      </button>
      {zoomed && (
        <Dialog title="Gambar" wide onClose={() => setZoomed(false)}>
          <div className="max-h-[70dvh] overflow-auto" tabIndex={0} role="group" aria-label="Gambar yang diperbesar, bisa digeser">
            <img src={src} alt={text} className="w-[max(100%,60rem)] max-w-none" />
          </div>
        </Dialog>
      )}
    </>
  );
}
