'use client';

import { useCallback, useEffect, useState } from 'react';
import { callSchool } from '@/lib/school-api';

/** Ambil data dari server, dan ulangi setiap `every` milidetik jika diisi. */
export function useSchool<T>(action: string, id?: string, every?: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [round, setRound] = useState(0);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const next = await callSchool<T>(action, { id });
        if (!active) return;
        setData(next);
        setError('');
      } catch (cause) {
        if (active) setError((cause as Error).message);
      }
      if (active && every) timer = setTimeout(load, every);
    }
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [action, id, every, round]);

  return { data, error, reload: useCallback(() => setRound((n) => n + 1), []) };
}

/** Jalankan satu tindakan, sambil mencatat sedang berjalan atau gagal. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = useCallback(async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, run };
}
