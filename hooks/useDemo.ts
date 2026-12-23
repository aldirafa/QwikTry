'use client';

import { useSyncExternalStore } from 'react';
import { getState, subscribe, type DemoState } from '@/lib/demo/store';

/** `null` selama render server, sebelum data browser tersedia. */
export function useDemo(): DemoState | null {
  return useSyncExternalStore(subscribe, getState, () => null);
}

let current = 0;
function subscribeClock(listener: () => void): () => void {
  const timer = setInterval(() => {
    current = Date.now();
    listener();
  }, 1000);
  return () => clearInterval(timer);
}

/** Waktu sekarang, diperbarui setiap detik. Bernilai 0 saat render server. */
export function useNow(): number {
  return useSyncExternalStore(subscribeClock, () => current || (current = Date.now()), () => 0);
}

const subscribeOnline = (listener: () => void) => {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
};

export function useOnline(): boolean {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
}
