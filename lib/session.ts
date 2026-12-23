import type { ExamSession, Participant } from './types';

// Tanpa I, O, 0, dan 1 supaya token tidak salah baca di papan tulis.
const TOKEN_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createToken(random: () => number = Math.random): string {
  return Array.from({ length: 6 }, () => TOKEN_CHARS[Math.floor(random() * TOKEN_CHARS.length)]).join('');
}

export const cleanToken = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');

const sameNumber = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export type SessionPhase = 'upcoming' | 'open' | 'closed';

export function sessionPhase(session: Pick<ExamSession, 'opensAt' | 'closesAt'>, now: number): SessionPhase {
  if (now < session.opensAt) return 'upcoming';
  return now < session.closesAt ? 'open' : 'closed';
}

export type JoinResult =
  | { ok: true; session: ExamSession; participant: Participant }
  | { ok: false; reason: string };

/** Cocokkan token dan nomor peserta. `number` boleh berupa nama bila sesi tanpa daftar peserta. */
export function findSeat(sessions: ExamSession[], rawToken: string, number: string, now: number): JoinResult {
  const token = cleanToken(rawToken);
  const matches = sessions.filter((s) => s.token === token);
  const session = matches.find((s) => sessionPhase(s, now) === 'open') ?? matches[0];
  if (!token || !session) return { ok: false, reason: 'Token tidak ditemukan. Cek lagi token dari pengawas.' };

  const phase = sessionPhase(session, now);
  if (phase === 'upcoming') return { ok: false, reason: 'Token ini belum berlaku. Tunggu sampai sesi dibuka.' };
  if (phase === 'closed') return { ok: false, reason: 'Token ini sudah tidak berlaku. Minta token baru ke pengawas.' };

  const typed = number.trim();
  if (!typed) return { ok: false, reason: 'Isi nomor peserta atau nama kamu dulu.' };
  if (session.roster.length === 0) return { ok: true, session, participant: { number: typed, name: typed } };

  const participant = session.roster.find((p) => sameNumber(p.number, typed));
  return participant
    ? { ok: true, session, participant }
    : { ok: false, reason: 'Nomor peserta tidak terdaftar di sesi ini. Cek lagi nomormu.' };
}

/** Baca daftar peserta yang ditempel dari Excel atau diketik "nomor, nama" per baris. */
export function parseRoster(text: string): { roster: Participant[]; duplicates: string[] } {
  const roster: Participant[] = [];
  const duplicates: string[] = [];
  for (const line of text.split('\n')) {
    const match = line.trim().match(/^([^\t,;]+)[\t,;]+(.+)$/);
    if (!match) continue;
    const participant = { number: match[1].trim(), name: match[2].trim() };
    if (roster.some((p) => sameNumber(p.number, participant.number))) duplicates.push(participant.number);
    else roster.push(participant);
  }
  return { roster, duplicates };
}
