function mulberry32(seed: number): () => number {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (Math.imul(31, hash) + value.charCodeAt(i)) | 0;
  }
  return hash;
}

export function createShuffleSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

// Deterministic per-question shuffle: stable across re-renders/navigation within
// a session (same sessionSeed), different across sessions (new sessionSeed) and
// across questions (questionId is mixed into the hash).
export function shuffleForQuestion<T>(items: T[], sessionSeed: number, questionId: string): T[] {
  const seed = (sessionSeed ^ hashString(questionId)) >>> 0;
  const rng = mulberry32(seed);
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
