/**
 * Aturan sinkronisasi antara gawai peserta dan server.
 *
 * Gawai selalu mengirim seluruh kemajuannya beserta nomor revisi, bukan satu per satu jawaban.
 * Kiriman yang hilang, ganda, atau datang terbalik karena itu tidak pernah merusak data:
 * revisi terbesar yang menang.
 */
import { allQuestions } from './exam';
import type { Answer, Answers, Attempt, Paper, PaperQuestion } from './types';

const MINUTE = 60_000;
/** Kelonggaran untuk kiriman yang berangkat tepat saat waktu habis. */
export const LATE_GRACE = 30_000;
const MAX_TEXT = 500;

const PROGRESS_KEYS = ['sectionIndex', 'sectionStartedAt', 'currentQuestionId', 'answers', 'flagged', 'leaves', 'away', 'finishedAt'] as const;

/** Bagian Attempt yang ditentukan gawai peserta. Sisanya milik server. */
export type Progress = Pick<Attempt, (typeof PROGRESS_KEYS)[number]>;

export function progressOf(attempt: Progress): Progress {
  return Object.fromEntries(PROGRESS_KEYS.map((key) => [key, attempt[key]])) as unknown as Progress;
}

/** Yang disimpan server untuk satu peserta yang sudah mulai. */
export interface Stored extends Progress {
  seed: number;
  startedAt: number;
  rev: number;
  /** Soal yang jawabannya berubah pada kiriman setelah waktunya habis, beserta jawaban sebelumnya. */
  late: Record<string, Answer | null>;
  /** Diakhiri pengawas. Jawaban yang masih tertinggal di gawai boleh menyusul satu kali. */
  forced?: boolean;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Jawaban yang dinilai. Jika pengawas menolak yang terlambat, jawaban sebelum waktu habis yang dipakai. */
export function scoredAnswers({ answers, late }: Pick<Stored, 'answers' | 'late'>, rejectLate: boolean | null): Answers {
  if (!rejectLate) return answers;
  const result = { ...answers };
  for (const [id, before] of Object.entries(late)) {
    if (before === null) delete result[id];
    else result[id] = before;
  }
  return result;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Terima hanya jawaban yang bentuknya cocok dengan soalnya. */
function cleanAnswer(question: PaperQuestion, value: unknown): Answer | undefined {
  switch (question.type) {
    case 'single':
      return question.options.some((o) => o.id === value) ? (value as string) : undefined;
    case 'multi':
      return Array.isArray(value) ? question.options.map((o) => o.id).filter((id) => value.includes(id)) : undefined;
    case 'judgment':
      return isRecord(value)
        ? Object.fromEntries(question.statements.filter((s) => typeof value[s.id] === 'boolean').map((s) => [s.id, value[s.id] as boolean]))
        : undefined;
    case 'short':
      return typeof value === 'string' ? value.slice(0, MAX_TEXT) : undefined;
  }
}

/** Batas akhir paling lambat untuk setiap bagian, dihitung dari yang sudah diketahui server. */
function latestEnds(stored: Stored, paper: Paper, extra: number[]): number[] {
  let end = stored.sectionStartedAt;
  return paper.sections.map((section, i) => (i < stored.sectionIndex ? 0 : (end += (section.minutes + (extra[i] ?? 0)) * MINUTE)));
}

const clamp = (value: unknown, min: number, max: number) =>
  Math.min(max, Math.max(min, typeof value === 'number' && Number.isFinite(value) ? value : max));

/** Gabungkan kiriman gawai ke data server. Isi kiriman tidak dipercaya begitu saja. */
export function mergeProgress(stored: Stored, rev: number, raw: unknown, paper: Paper, extra: number[], now: number): Stored {
  if (stored.finishedAt !== null || rev <= stored.rev || !isRecord(raw)) return stored;

  const ends = latestEnds(stored, paper, extra);
  const sectionIndex = Math.trunc(clamp(raw.sectionIndex, stored.sectionIndex, paper.sections.length - 1));
  const answers: Answers = {};
  const late = { ...stored.late };
  const incoming = isRecord(raw.answers) ? raw.answers : {};

  paper.sections.forEach((section, i) => {
    for (const question of section.questions) {
      const before = stored.answers[question.id];
      // Bagian yang sudah ditutup tidak bisa diubah lagi, bagian yang belum dibuka belum bisa diisi.
      const after = i < stored.sectionIndex ? before : i <= sectionIndex ? cleanAnswer(question, incoming[question.id]) : undefined;
      if (after !== undefined) answers[question.id] = after;
      if (i >= stored.sectionIndex && now > ends[i] + LATE_GRACE && !(question.id in late) && !same(after, before)) late[question.id] = before ?? null;
    }
  });

  const ids = new Set(allQuestions(paper).map((q) => q.id));
  const here = paper.sections[sectionIndex].questions;
  return {
    seed: stored.seed,
    startedAt: stored.startedAt,
    rev,
    late,
    sectionIndex,
    sectionStartedAt:
      sectionIndex === stored.sectionIndex
        ? stored.sectionStartedAt
        : clamp(raw.sectionStartedAt, stored.sectionStartedAt, Math.min(now, ends[sectionIndex - 1])),
    currentQuestionId: here.find((q) => q.id === raw.currentQuestionId)?.id ?? here[0].id,
    answers,
    flagged: Array.isArray(raw.flagged) ? [...new Set(raw.flagged.filter((id): id is string => ids.has(id)))] : [],
    leaves: Math.trunc(clamp(raw.leaves, stored.leaves, 9_999)),
    away: raw.away === true,
    finishedAt: typeof raw.finishedAt === 'number' ? clamp(raw.finishedAt, stored.startedAt, Math.min(now, ends[paper.sections.length - 1])) : null,
  };
}

export interface Incoming {
  rev: number;
  /** Naik setiap kali server mengubah ujian peserta. Kiriman dari ronde lama tidak boleh menutup ujian lagi. */
  round: number;
  progress?: unknown;
  /** Gawai menutup ujian karena waktunya habis, bukan karena peserta menekan selesai. */
  ranOut?: boolean;
}

/** Terapkan satu kiriman, termasuk saat pengawas mengakhiri atau menambah waktu selagi gawainya terputus. */
export function receive(stored: Stored, round: number, incoming: Incoming, paper: Paper, extra: number[], now: number): { stored: Stored; round: number } {
  if (!isRecord(incoming.progress) || incoming.rev <= stored.rev) return { stored, round };

  if (stored.forced) {
    const next = mergeProgress({ ...stored, finishedAt: null }, incoming.rev, incoming.progress, paper, extra, now);
    const late = { ...stored.late };
    if (now > stored.finishedAt! + LATE_GRACE) {
      for (const id of new Set([...Object.keys(stored.answers), ...Object.keys(next.answers)])) {
        if (!(id in late) && !same(next.answers[id], stored.answers[id])) late[id] = stored.answers[id] ?? null;
      }
    }
    return { stored: { ...next, late, finishedAt: stored.finishedAt }, round };
  }

  const progress = incoming.round < round ? { ...incoming.progress, finishedAt: null } : incoming.progress;
  const next = mergeProgress(stored, incoming.rev, progress, paper, extra, now);
  const end = next.sectionStartedAt + (paper.sections[next.sectionIndex].minutes + (extra[next.sectionIndex] ?? 0)) * MINUTE;
  // Pengawas menambah waktu selagi gawainya terputus dan telanjur terkunci: buka lagi.
  if (incoming.ranOut && stored.finishedAt === null && next.finishedAt !== null && now < end) {
    return { stored: { ...next, finishedAt: null }, round: round + 1 };
  }
  return { stored: next, round };
}
