'use client';

import { useSyncExternalStore } from 'react';
import { getState, subscribe, type DemoState } from '@/lib/demo/store';

/** `null` selama render server, sebelum data browser tersedia. */
export function useDemo(): DemoState | null {
  return useSyncExternalStore(subscribe, getState, () => null);
}
