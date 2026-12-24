import { LETTERS, newId } from './exam';
import type { Passage, Question } from './types';

export const QUESTION_LINE = /^(\d{1,3})\s*[.)]\s*([\s\S]*)$/;
export const OPTION_LINE = /^(\*)?\s*\(?([A-Ha-h])\s*[.)]\s*([\s\S]*)$/;
/** Pilihan berikutnya di baris yang sama, dipisah tab atau beberapa spasi. */
export const INLINE_OPTION = /(?:\t|\s{2,})(?=\s*\*?\(?[A-Ha-h][.)]\s*\S)/g;
const STATEMENT_LINE = /^[-•]\s*(.+?)\s*[[(]\s*(benar|salah|b|s)\s*[\])]$/i;
const KEY_LINE = /^(?:kunci(?:\s+jawaban)?|jawaban|jawab)\s*[:=]\s*(.+)$/i;
export const KEY_HEADING = /^\W*(?:kunci(?:\s+jawaban)?|jawaban)(?:\s+soal)?\W*$/i;
const EXPLANATION_LINE = /^pembahasan\s*[:=]\s*(.*)$/i;
const NOTE_LINE = /^catatan untuk guru\s*[:=]\s*(.+)$/i;
const EXPLANATION_HEADING = /^\W*pembahasan\W*$/i;
const KEY_PAIR = /(\d{1,3})\s*[.):-]?\s*([A-Ha-h](?:\s*(?:,|&|dan)\s*[A-Ha-h])*)(?![A-Za-z])/g;
const KEY_LETTERS = /^[A-Ha-h](?:\s*(?:,|;|&|dan|\s)\s*[A-Ha-h])*\.?$/;
const PASSAGE_WORD = /teks|bacaan|bacalah|wacana|kutipan|paragraf|stimulus|cermati|perhatikan|gunakan|infografis|tabel|grafik/i;
const PASSAGE_RANGE = /(?:soal|nomor|no\.?)\D{0,12}(\d{1,3})\s*(?:-|–|—|s\.?\s*\/?\s*d\.?|sampai(?:\s+dengan)?|hingga|dan)\s*(?:nomor\s*|no\.?\s*)?(\d{1,3})/i;

/** Satu baris sumber. Teks tempelan hanya punya `text`, sisanya dari Word. */
export interface SourceLine {
  text: string;
  /** Daftar otomatis asalnya, untuk membedakan nomor soal dari daftar di dalam soal. */
  list?: string;
  /** Paragraf utuh, bukan potongan baris. */
  paragraph?: boolean;
  colored?: boolean;
  bold?: boolean;
  images?: string[];
  unreadable?: boolean;
  /** Isi sel, jika baris ini sebuah tabel. */
  cells?: string[][];
  /** Tabel kunci jawaban, bukan bagian soal. */
  keys?: boolean;
  judgment?: { labels: [string, string]; statements: { text: string; answer: boolean | null }[] };
}

export interface ImageRef {
  file: string;
  label?: string;
}

export interface Imported {
  questions: Question[];
  passages: Passage[];
  warnings: string[];
  /** Gambar per id soal atau teks bacaan. */
  images: Map<string, ImageRef[]>;
  /** Catatan untuk guru per id soal. */
  notes: Map<string, string>;
}

interface Option {
  letter: string;
  text: string;
  starred: boolean;
  colored: boolean;
  bold: boolean;
}

interface Draft {
  id: string;
  number: number;
  passageId?: string;
  prompt: string[];
  options: Option[];
  /** Selisih huruf jika daftar otomatisnya tidak mulai dari A. */
  offset: number;
  statements: { text: string; answer: boolean | null }[];
  labels: [string, string];
  key: string;
  explanation: string[] | null;
  images: ImageRef[];
  /** Daftar bernomor yang ternyata bagian dari soal ini. */
  inner: Set<string>;
  ignored: string[];
  unreadable: boolean;
}

interface Stimulus {
  id: string;
  from: number;
  to: number;
  body: string[];
  images: ImageRef[];
}

/** Paragraf Word dipisah baris kosong supaya tidak menyatu di layar peserta. */
const add = (lines: string[], line: SourceLine) => {
  if (line.paragraph && lines.some((l) => l !== '')) lines.push('');
  lines.push(line.text.trim());
};

function keyLetters(key: string): string[] {
  const single = key.match(/^([A-Ha-h])\s*[.)]\s*\S/);
  if (single) return [single[1].toUpperCase()];
  return KEY_LETTERS.test(key) ? (key.replace(/dan/gi, ' ').toUpperCase().match(/[A-H]/g) ?? []) : [];
}

function toQuestion(draft: Draft, warnings: string[]): Question {
  const warn = (text: string) => void warnings.push(`Soal ${draft.number}: ${text}`);
  const base = {
    id: draft.id,
    passageId: draft.passageId,
    prompt: draft.prompt.join('\n').trim(),
    points: 1,
    explanation: draft.explanation?.join('\n').trim() || undefined,
  };
  if (draft.unreadable) warn('ada rumus atau gambar lama yang tidak bisa dibaca. Ketik ulang, atau tempel sebagai foto.');
  if (draft.ignored.length > 0) warn(`teks setelah pilihan tidak dimasukkan: "${draft.ignored.join(' ').slice(0, 60)}".`);

  if (draft.statements.length > 0) {
    const keys = draft.key.match(/\b(benar|salah|b|s)\b/gi) ?? [];
    const known = keys.length === draft.statements.length ? keys.map((k) => /^b/i.test(k)) : null;
    const answers = draft.statements.map((s, i) => s.answer ?? known?.[i] ?? null);
    if (answers.includes(null)) warn(`kunci pernyataan belum lengkap, sementara diisi ${draft.labels[1]}.`);
    const statements = draft.statements.map(({ text }, i) => ({ id: newId(), text, answer: answers[i] ?? false }));
    return { ...base, type: 'judgment', labels: draft.labels, statements };
  }
  if (draft.options.length === 0) {
    if (!draft.key) warn('belum ada kunci jawaban.');
    const accepted = draft.key.split(/\s*(?:\||;|\batau\b)\s*/).filter(Boolean);
    return { ...base, type: 'short', accepted };
  }

  const sorted = [...draft.options].sort((a, b) => a.letter.localeCompare(b.letter));
  const named = keyLetters(draft.key);
  let isKey = (o: Option) => o.starred || named.includes(o.letter);
  if (!sorted.some(isKey)) {
    // Tanpa kunci tertulis: pilihan yang tampil beda dari yang lain biasanya jawabannya.
    const mark = (['colored', 'bold'] as const).find((m) => sorted.some((o) => o[m]) && !sorted.every((o) => o[m]));
    if (mark) {
      isKey = (o) => o[mark];
      warn(`kunci ditebak dari pilihan yang ${mark === 'bold' ? 'dicetak tebal' : 'diberi warna'} (${sorted.filter(isKey).map((o) => o.letter).join(', ')}).`);
    } else warn('belum ada kunci jawaban.');
  }
  const options = sorted.map((option) => ({ id: newId(), text: option.text, correct: isKey(option) }));
  const correctIds = options.filter((o) => o.correct).map((o) => o.id);
  const choices = options.map(({ id, text }) => ({ id, text }));
  return correctIds.length > 1
    ? { ...base, type: 'multi', options: choices, correctIds }
    : { ...base, type: 'single', options: choices, correctId: correctIds[0] ?? '' };
}

function toPassage({ id, from, to, body }: Stimulus): Passage {
  const blocks = body.filter(Boolean);
  const source = blocks.at(-1)?.match(/^\W*sumber\s*:\s*(.+?)\W*$/i)?.[1];
  if (source) body = body.slice(0, body.lastIndexOf(blocks.at(-1)!));
  const first = blocks[0]?.replace(/\*\*/g, '') ?? '';
  const titled = blocks.length > 1 && first.length <= 90 && !/[.?!:|,]$/.test(first);
  return {
    id,
    title: titled ? first : `Teks soal ${from} sampai ${to}`,
    body: (titled ? body.slice(body.indexOf(blocks[0]) + 1) : body).join('\n').trim(),
    source,
  };
}

/** Kunci yang dikumpulkan di akhir: "1. A 2. C", satu per baris, atau tabel. */
function readKeys({ text, cells }: SourceLine): [number, string][] {
  if (cells) {
    const [top, bottom] = cells;
    if (cells.length === 2 && top.filter((c) => /^\d+$/.test(c)).length > 1) {
      return top.flatMap((c, i): [number, string][] => (/^\d+$/.test(c) && bottom[i] ? [[Number(c), bottom[i]]] : []));
    }
    return cells.flatMap((row) => {
      const pairs: [number, string][] = [];
      for (let i = 0; i + 1 < row.length; i++) {
        if (/^\d+[.)]?$/.test(row[i]) && row[i + 1]) pairs.push([parseInt(row[i]), row[++i]]);
      }
      return pairs;
    });
  }
  const columns = text.split(/\t|\s{2,}/).map((c) => c.match(QUESTION_LINE));
  if (columns.length > 1 && columns.every((c) => c !== null)) return columns.map((c) => [Number(c[1]), c[2].trim()]);
  const pairs = Array.from(text.matchAll(KEY_PAIR), (m): [number, string] => [Number(m[1]), m[2]]);
  const whole = text.match(QUESTION_LINE);
  return pairs.length > 1 || !whole ? pairs : [[Number(whole[1]), whole[2].trim()]];
}

/**
 * Kenali soal dari baris-baris teks.
 * Tipe ditebak dari bentuknya: kunci lebih dari satu berarti kompleks,
 * pernyataan dengan Benar/Salah berarti kategori, tanpa pilihan berarti isian.
 */
export function parseLines(lines: SourceLine[]): Imported {
  const drafts: Draft[] = [];
  const passages: Stimulus[] = [];
  const warnings: string[] = [];
  const notes = new Map<string, string>();
  let open: Stimulus | null = null;
  /** Bagian akhir dokumen yang berisi kunci atau pembahasan semua soal. */
  let appendix: 'keys' | 'explanations' | null = null;
  let explained: Draft | undefined;
  const byNumber = (n: number) => drafts.find((d) => d.number === n && !d.key) ?? drafts.find((d) => d.number === n);

  for (const line of lines) {
    const text = line.text.trim();
    const draft = drafts.at(-1);
    const start = text.match(QUESTION_LINE);
    const images = (line.images ?? []).map((file): ImageRef => ({ file }));

    if (draft && KEY_HEADING.test(text)) {
      appendix = 'keys';
      continue;
    }
    if (appendix === 'keys' && EXPLANATION_HEADING.test(text)) {
      appendix = 'explanations';
      continue;
    }
    if (appendix && draft && !(start && Number(start[1]) === draft.number + 1)) {
      if (appendix === 'keys') {
        const found = readKeys(line);
        for (const [n, key] of found) {
          const target = byNumber(n);
          if (target) target.key ||= key;
        }
        if (found.length === 0 && keyLetters(text).length > 0) draft.key ||= text;
      } else {
        if (start && byNumber(Number(start[1]))) {
          explained = drafts.find((d) => d.number === Number(start[1]));
          explained!.explanation ??= [start[2]];
        } else if (explained) add(explained.explanation!, line);
      }
      continue;
    }
    appendix = null;

    const range = PASSAGE_WORD.test(text) && !OPTION_LINE.test(text) ? text.match(PASSAGE_RANGE) : null;
    if (range && Number(range[2]) > Number(range[1]) && Number(range[2]) - Number(range[1]) < 30 && Number(range[1]) === (draft?.number ?? Number(range[1]) - 1) + 1) {
      open = { id: newId(), from: Number(range[1]), to: Number(range[2]), body: [], images };
      passages.push(open);
      continue;
    }

    if (start) {
      const number = Number(start[1]);
      const list = line.list ?? text.match(/^\d+\s*([.)])/)![1];
      const done = Boolean(draft && (draft.options.length > 0 || draft.key || draft.statements.length > 0));
      // Nomor harus berurutan agar daftar bernomor di dalam soal tidak dianggap soal baru.
      const follows = open ? number === open.from : !draft || number === draft.number + 1;
      // Bagian baru sering mulai lagi dari nomor 1.
      const restarts = !open && done && number === 1 && !draft!.explanation;
      const isInner = draft?.inner.has(list) && (line.list !== undefined || !done);
      if ((follows && !isInner) || restarts) {
        const passage = passages.at(-1);
        drafts.push({
          id: newId(), number, prompt: [start[2]], options: [], offset: 0, statements: [], labels: ['Benar', 'Salah'], key: '', explanation: null,
          passageId: passage && !restarts && number >= passage.from && number <= passage.to ? passage.id : undefined,
          images, inner: new Set(), ignored: [], unreadable: Boolean(line.unreadable),
        });
        open = null;
        continue;
      }
      if (!open) draft?.inner.add(list);
    }
    if (open) {
      add(open.body, line);
      open.images.push(...images);
      if (line.unreadable) warnings.push(`Teks soal ${open.from} sampai ${open.to}: ada gambar atau rumus yang tidak bisa dibaca.`);
      continue;
    }
    if (!draft) continue;
    draft.unreadable ||= Boolean(line.unreadable);

    const option = text.match(OPTION_LINE);
    const statement = text.match(STATEMENT_LINE);
    const key = text.match(KEY_LINE);
    const explanation = text.match(EXPLANATION_LINE);
    if (line.judgment) {
      draft.statements.push(...line.judgment.statements);
      draft.labels = line.judgment.labels;
      continue;
    }
    if (key) {
      draft.key = key[1].trim();
      continue;
    }
    const note = text.match(NOTE_LINE);
    if (note) {
      notes.set(draft.id, note[1]);
      continue;
    }
    if (explanation) {
      draft.explanation = [explanation[1]];
      continue;
    }
    if (draft.explanation) {
      add(draft.explanation, line);
      continue;
    }
    if (statement) {
      draft.statements.push({ text: statement[1], answer: /^b/i.test(statement[2]) });
      continue;
    }

    if (option && (option[3] || images.length > 0)) {
      const at = LETTERS.indexOf(option[2].toUpperCase());
      const used = (index: number) => draft.options.some((o) => o.letter === LETTERS[index]);
      // Daftar a, b, c di dalam soal, lalu pilihan A, B, C yang sebenarnya.
      if (at === 0 && used(0) && !draft.key) {
        for (const o of draft.options) draft.prompt.push('', `${o.letter.toLowerCase()}. ${o.text}`);
        draft.options = [];
      }
      if (draft.options.length === 0) draft.offset = line.list ? at : 0;
      const index = at - draft.offset;
      if ((draft.options.length > 0 || index === 0) && index >= 0 && !used(index)) {
        const letter = LETTERS[index];
        draft.images.push(...images.map(({ file }) => ({ file, label: `Gambar ${letter}` })));
        draft.options.push({
          letter, text: option[3].trim() || `Gambar ${letter}`, starred: Boolean(option[1]), colored: Boolean(line.colored), bold: Boolean(line.bold),
        });
        continue;
      }
    }

    draft.images.push(...images);
    if (!text) {
      if (!line.paragraph && draft.options.length === 0) draft.prompt.push('');
    } else if (draft.options.length > 0 || draft.statements.length > 0) {
      // Di Word, sambungan pilihan tetap satu paragraf. Paragraf baru berarti hal lain, misalnya judul bagian.
      if (line.paragraph || draft.options.length === 0) draft.ignored.push(text);
      else draft.options.at(-1)!.text += ` ${text}`;
    } else add(draft.prompt, line);
  }

  const questions = drafts.map((draft) => toQuestion(draft, warnings));
  const images = new Map([...drafts, ...passages].filter((d) => d.images.length > 0).map((d) => [d.id, d.images]));
  return { questions, passages: passages.map(toPassage), warnings, images, notes };
}

/** Soal yang ditempel dari Word, WhatsApp, atau catatan. */
export function parsePastedQuestions(text: string): Imported {
  const lines = text
    .replace(/\r/g, '')
    .split('\n')
    .flatMap((line) => (OPTION_LINE.test(line.trim()) ? line.split(INLINE_OPTION) : [line]))
    .map((line) => ({ text: line.trim() }));
  return parseLines(lines);
}
