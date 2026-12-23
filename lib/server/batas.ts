/**
 * Pembatas percobaan di memori. Cukup karena satu sekolah memakai satu server.
 * Satu sekolah biasanya berbagi satu alamat IP, jadi batas per IP harus longgar.
 */
import { Rejected } from '@/lib/exam-client';

const MAX_KEYS = 10_000;

export function createLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const failures = new Map<string, { count: number; until: number }>();
  return {
    /** Lempar jika kunci ini sudah terlalu sering gagal. */
    check(key: string) {
      const entry = failures.get(key);
      if (!entry || entry.until <= now()) return;
      if (entry.count >= max) {
        throw new Rejected(429, `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil((entry.until - now()) / 60_000)} menit.`);
      }
    },
    fail(key: string) {
      const entry = failures.get(key);
      if (entry && entry.until > now()) entry.count++;
      else {
        if (failures.size >= MAX_KEYS) failures.delete(failures.keys().next().value!);
        failures.set(key, { count: 1, until: now() + windowMs });
      }
    },
    clear: (key: string) => void failures.delete(key),
  };
}
