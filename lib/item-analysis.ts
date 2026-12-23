/** Analisis butir soal: seberapa sulit, dan apakah bisa membedakan peserta yang paham dari yang belum. */
import { LETTERS } from './exam';
import { normalizeShort, scoreExam, scoreQuestion } from './scoring';
import type { Answers, Exam, Question, QuestionType } from './types';

/** Di bawah ini daya pembeda tidak dihitung, karena hasilnya kebetulan saja. */
export const MIN_PARTICIPANTS = 10;
/** Di bawah ini hasilnya baru petunjuk kasar. */
export const RELIABLE_PARTICIPANTS = 30;
/** Porsi peserta di kelompok atas dan bawah, sesuai kebiasaan analisis butir. */
const GROUP = 0.27;
const MAX_WRITTEN = 6;

export interface ItemChoice {
  label: string;
  text: string;
  count: number;
  isKey: boolean;
}

export interface ItemStats {
  number: number;
  type: QuestionType;
  prompt: string;
  /** Rata-rata nilai soal ini, dari 0 sampai 1. */
  ease: number;
  /** Selisih kelompok atas dan bawah, dari -1 sampai 1. Kosong jika pesertanya terlalu sedikit. */
  discrimination: number | null;
  blank: number;
  /** Pilihan yang diambil, pernyataan yang dijawab benar, atau isian yang ditulis. */
  choices: ItemChoice[];
  notes: string[];
}

export interface Analysis {
  participants: number;
  /** Rata-rata nilai dalam persen. */
  average: number;
  items: ItemStats[];
}

export const easeLabel = (ease: number) => (ease < 0.3 ? 'Sukar' : ease <= 0.7 ? 'Sedang' : 'Mudah');
export const discriminationLabel = (d: number) => (d < 0 ? 'Terbalik' : d < 0.2 ? 'Lemah' : d < 0.4 ? 'Cukup' : 'Baik');

/** Rata-rata kelompok teratas. Peserta yang nilainya sama di batas kelompok dihitung sebagian, supaya urutan tidak berpengaruh. */
function groupMean(rows: { total: number; value: number }[], size: number): number {
  const sorted = [...rows].sort((a, b) => b.total - a.total);
  const limit = sorted[Math.ceil(size) - 1].total;
  const above = sorted.filter((r) => r.total > limit);
  const tied = sorted.filter((r) => r.total === limit);
  const sum = (list: typeof rows) => list.reduce((s, r) => s + r.value, 0);
  return (sum(above) + (sum(tied) * (size - above.length)) / tied.length) / size;
}

function choicesOf(question: Question, answers: Answers[]): ItemChoice[] {
  const given = answers.map((a) => a[question.id]);
  switch (question.type) {
    case 'single':
    case 'multi': {
      const keys = question.type === 'single' ? [question.correctId] : question.correctIds;
      return question.options.map(({ id, text }, i) => ({
        label: LETTERS[i], text, isKey: keys.includes(id), count: given.filter((g) => g === id || (Array.isArray(g) && g.includes(id))).length,
      }));
    }
    case 'judgment':
      return question.statements.map((s, i) => ({
        label: String(i + 1), text: `${s.text} (${question.labels[s.answer ? 0 : 1]})`, isKey: true,
        count: given.filter((g) => typeof g === 'object' && !Array.isArray(g) && g[s.id] === s.answer).length,
      }));
    case 'short': {
      const accepted = question.accepted.map(normalizeShort);
      const written = new Map<string, number>();
      for (const g of given) if (typeof g === 'string' && g.trim()) written.set(normalizeShort(g), (written.get(normalizeShort(g)) ?? 0) + 1);
      return [...written].sort((a, b) => b[1] - a[1]).slice(0, MAX_WRITTEN).map(([text, count]) => ({ label: '', text, count, isKey: accepted.includes(text) }));
    }
  }
}

function notesOf(question: Question, stats: Omit<ItemStats, 'notes'>, participants: number): string[] {
  const notes: string[] = [];
  if (stats.discrimination !== null && stats.discrimination < 0) {
    notes.push('Peserta bernilai rendah lebih banyak benar daripada yang bernilai tinggi. Cek kunci dan kalimat soalnya.');
  }
  if (question.type !== 'single') return notes;
  const key = stats.choices.find((c) => c.isKey);
  const favourite = stats.choices.filter((c) => !c.isKey).sort((a, b) => b.count - a.count)[0];
  if (key && favourite && favourite.count > key.count) notes.push(`Paling banyak dijawab ${favourite.label}, padahal kuncinya ${key.label}. Pastikan kuncinya benar.`);
  const unused = stats.choices.filter((c) => !c.isKey && c.count < participants * 0.05).map((c) => c.label);
  if (participants >= RELIABLE_PARTICIPANTS && unused.length > 0) notes.push(`Pilihan ${unused.join(', ')} hampir tidak ada yang memilih. Buat pengecohnya lebih masuk akal.`);
  return notes;
}

/** `answers`: jawaban setiap peserta yang sudah selesai. */
export function analyzeItems(exam: Exam, answers: Answers[]): Analysis {
  const participants = answers.length;
  if (participants === 0) return { participants, average: 0, items: [] };
  const totals = answers.map((a) => scoreExam(exam, a));
  const items = exam.sections.flatMap((s) => s.questions).map((question, i): ItemStats => {
    const rows = answers.map((a, n) => ({ total: totals[n].earned, value: scoreQuestion(question, a[question.id], exam.partialCredit) / question.points }));
    const size = participants * GROUP;
    const low = rows.map((r) => ({ ...r, total: -r.total }));
    const stats = {
      number: i + 1,
      type: question.type,
      prompt: question.prompt,
      ease: rows.reduce((sum, r) => sum + r.value, 0) / participants,
      discrimination: participants < MIN_PARTICIPANTS ? null : groupMean(rows, size) - groupMean(low, size),
      blank: answers.filter((a) => a[question.id] === undefined).length,
      choices: choicesOf(question, answers),
    };
    return { ...stats, notes: notesOf(question, stats, participants) };
  });
  return { participants, average: Math.round(totals.reduce((sum, t) => sum + t.percent, 0) / participants), items };
}
