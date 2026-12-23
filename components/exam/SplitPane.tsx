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
  const [dragging, setDragging] = useState(false);
  // Panel meluncur saat tombol ditekan, tetapi menempel di jari saat digeser.
  const glide = dragging ? '' : 'transition-[flex-grow] duration-250 ease-out';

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
        className={`min-h-0 min-w-0 overflow-y-auto overscroll-contain bg-white ${glide}`}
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
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
        }}
        onPointerMove={drag}
        onLostPointerCapture={() => setDragging(false)}
        className={`group relative z-10 flex h-12 shrink-0 cursor-row-resize touch-none items-center justify-between border-y border-line px-2 select-none split:h-auto split:w-4 split:cursor-col-resize split:justify-center split:border-x split:border-y-0 split:px-0 ${dragging ? 'bg-line' : 'bg-canvas'}`}
      >
        <span aria-hidden="true" className="flex h-full flex-1 items-center gap-2 pl-2 text-sm font-semibold text-soft split:hidden">
          <svg viewBox="0 0 16 20" className="h-5 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 6l4-4 4 4M4 14l4 4 4-4M2 10h12" />
          </svg>
          Geser
        </span>
        <span aria-hidden="true" className={`hidden h-10 w-1 rounded-full transition-colors split:block ${dragging ? 'bg-active' : 'bg-soft/40 group-hover:bg-active'}`} />
        <div className="flex split:hidden" onPointerDown={(event) => event.stopPropagation()}>
          {SNAPS.map((snap) => {
            const active = snap.value === 45 ? size > 0 && size < 100 : size === snap.value;
            return (
            <button
              key={snap.label}
              type="button"
              aria-pressed={active}
              onClick={() => setSize(snap.value)}
              className={`h-9 rounded-md px-3 text-sm font-semibold transition-colors ${active ? 'bg-ink text-white' : 'text-soft'}`}
            >
              {snap.label}
            </button>
            );
          })}
        </div>
      </div>
      <section
        aria-label="Soal"
        inert={size === 100}
        style={{ flexBasis: 0, flexGrow: 100 - size }}
        className={`min-h-0 min-w-0 overflow-hidden ${glide}`}
      >
        {second}
      </section>
    </div>
  );
}
