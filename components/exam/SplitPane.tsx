'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

const MIN = 20;
const MAX = 80;
const clamp = (value: number) => Math.min(MAX, Math.max(MIN, value));
const SNAPS = [
  { label: 'Teks', value: 100 },
  { label: 'Bagi dua', value: 45 },
  { label: 'Soal', value: 0 },
];

/**
 * Teks dan soal selalu terlihat bersama: atas-bawah di HP tegak, kiri-kanan di layar lebar.
 * Pembatasnya bisa digeser, dan tiap panel punya gulungan sendiri.
 */
export function SplitPane({ first, second }: { first: ReactNode; second: ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(45);

  // Tombol Teks/Soal hanya ada di HP tegak. Saat HP diputar, pastikan kedua panel terlihat lagi.
  useEffect(() => {
    const orientation = window.matchMedia('(orientation: landscape)');
    const reveal = () => setSize((value) => (value < MIN || value > MAX ? 45 : value));
    orientation.addEventListener('change', reveal);
    return () => orientation.removeEventListener('change', reveal);
  }, []);

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = container.current!.getBoundingClientRect();
    const sideBySide = getComputedStyle(container.current!).flexDirection === 'row';
    const ratio = sideBySide ? (event.clientX - box.left) / box.width : (event.clientY - box.top) / box.height;
    setSize(clamp(Math.round(ratio * 100)));
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowUp: -5, ArrowLeft: -5, ArrowDown: 5, ArrowRight: 5 }[event.key];
    if (!step) return;
    event.preventDefault();
    setSize((value) => clamp(value + step));
  }

  return (
    <div ref={container} className="flex min-h-0 flex-1 flex-col split:flex-row">
      <section
        aria-label="Teks bacaan"
        tabIndex={0}
        inert={size === 0}
        style={{ flexBasis: 0, flexGrow: size }}
        className="min-h-0 min-w-0 overflow-y-auto overscroll-contain bg-white"
      >
        <div className="p-4 split:p-6">{first}</div>
      </section>
      <div
        role="separator"
        aria-label="Geser untuk mengatur ukuran teks dan soal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={size}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={drag}
        className="relative z-10 flex h-11 shrink-0 cursor-row-resize touch-none items-center justify-center gap-1 border-y border-line bg-canvas select-none split:h-auto split:w-4 split:cursor-col-resize split:border-x split:border-y-0"
      >
        <span aria-hidden="true" className="absolute top-1 h-1 w-10 rounded-full bg-soft/40 split:static split:h-10 split:w-1" />
        <div className="mt-1.5 flex split:hidden" onPointerDown={(event) => event.stopPropagation()}>
          {SNAPS.map((snap) => (
            <button
              key={snap.label}
              type="button"
              aria-pressed={size === snap.value}
              onClick={() => setSize(snap.value)}
              className={`h-9 rounded-md px-3 text-sm font-semibold ${size === snap.value ? 'bg-ink text-white' : 'text-soft'}`}
            >
              {snap.label}
            </button>
          ))}
        </div>
      </div>
      <section
        aria-label="Soal"
        inert={size === 100}
        style={{ flexBasis: 0, flexGrow: 100 - size }}
        className="min-h-0 min-w-0 overflow-hidden"
      >
        {second}
      </section>
    </div>
  );
}
