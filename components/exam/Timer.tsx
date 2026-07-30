'use client';

import { useEffect, useRef, useState } from 'react';
import { useExamState } from '@/hooks/useExamState';

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function Timer() {
  const { examEndAt, submit } = useExamState();
  const [now, setNow] = useState(() => Date.now());
  const hasAutoSubmittedRef = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (examEndAt === null) return;
    if (now >= examEndAt && !hasAutoSubmittedRef.current) {
      hasAutoSubmittedRef.current = true;
      submit();
    }
  }, [now, examEndAt, submit]);

  if (examEndAt === null) return null;

  const remaining = examEndAt - now;
  const isLow = remaining <= 5 * 60_000;

  return (
    <div
      className={`rounded-lg border px-3 py-1.5 font-mono text-lg font-semibold tabular-nums ${
        isLow ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-300 bg-white text-slate-700'
      }`}
      aria-live="polite"
    >
      {formatRemaining(remaining)}
    </div>
  );
}
