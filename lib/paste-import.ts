import { newId } from './exam';
import type { Question } from './types';

const QUESTION_LINE = /^(\d{1,3})\s*[.)]\s*(.*)$/;
const OPTION_LINE = /^(\*)?\s*([A-Ha-h])\s*[.)]\s*(.+)$/;
const STATEMENT_LINE = /^[-•]\s*(.+?)\s*[[(]\s*(benar|salah|b|s)\s*[\])]$/i;
const KEY_LINE = /^(?:kunci(?:\s+jawaban)?|jawaban|jawab)\s*[:=]\s*(.+)$/i;
const EXPLANATION_LINE = /^pembahasan\s*[:=]\s*(.*)$/i;

interface Draft {
  number: string;
  prompt: string[];
  options: { letter: string; text: string; starred: boolean }[];
  statements: { text: string; answer: boolean }[];
  key: string;
  explanation: string[] | null;
}

function toQuestion(draft: Draft, warnings: string[]): Question {
  const base = {
    id: newId(),
    prompt: draft.prompt.join('\n').trim(),
    points: 1,
    explanation: draft.explanation?.join('\n').trim() || undefined,
  };

  if (draft.statements.length > 0) {
    const statements = draft.statements.map((s) => ({ id: newId(), ...s }));
    return { ...base, type: 'judgment', labels: ['Benar', 'Salah'], statements };
  }
  if (draft.options.length === 0) {
    if (!draft.key) warnings.push(`Soal ${draft.number}: belum ada kunci jawaban.`);
    const accepted = draft.key.split(/\s*(?:\||;|\batau\b)\s*/).filter(Boolean);
    return { ...base, type: 'short', accepted };
  }

  const letters: string[] = /^[A-Ha-h](?:\s*(?:,|;|&|dan|\s)\s*[A-Ha-h])*\.?$/.test(draft.key)
    ? (draft.key.replace(/dan/gi, ' ').toUpperCase().match(/[A-H]/g) ?? [])
    : [];
  const options = draft.options.map(({ letter, text, starred }) => ({
    id: newId(),
    text,
    correct: starred || letters.includes(letter),
  }));
  const correctIds = options.filter((o) => o.correct).map((o) => o.id);
  const choices = options.map(({ id, text }) => ({ id, text }));
  if (correctIds.length === 0) warnings.push(`Soal ${draft.number}: belum ada kunci jawaban.`);
  return correctIds.length > 1
    ? { ...base, type: 'multi', options: choices, correctIds }
    : { ...base, type: 'single', options: choices, correctId: correctIds[0] ?? '' };
}

/**
 * Ubah soal yang ditempel dari Word atau WhatsApp menjadi soal QwikTry.
 * Tipe ditebak dari bentuknya: kunci lebih dari satu berarti kompleks,
 * baris "- pernyataan (Benar)" berarti Benar/Salah, tanpa pilihan berarti isian.
 */
export function parsePastedQuestions(text: string): { questions: Question[]; warnings: string[] } {
  const drafts: Draft[] = [];
  const warnings: string[] = [];

  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    const draft = drafts.at(-1);
    const start = line.match(QUESTION_LINE);

    // Nomor harus berurutan agar daftar bernomor di dalam soal tidak dianggap soal baru.
    if (start && (!draft || Number(start[1]) === Number(draft.number) + 1)) {
      drafts.push({ number: start[1], prompt: [start[2]], options: [], statements: [], key: '', explanation: null });
      continue;
    }
    if (!draft) continue;

    const option = line.match(OPTION_LINE);
    const statement = line.match(STATEMENT_LINE);
    const key = line.match(KEY_LINE);
    const explanation = line.match(EXPLANATION_LINE);
    if (key) draft.key = key[1].trim();
    else if (explanation) draft.explanation = [explanation[1]];
    else if (draft.explanation) draft.explanation.push(line);
    else if (statement) draft.statements.push({ text: statement[1], answer: /^b/i.test(statement[2]) });
    else if (option) draft.options.push({ letter: option[2].toUpperCase(), text: option[3], starred: Boolean(option[1]) });
    else if (line && draft.options.length > 0) draft.options.at(-1)!.text += ` ${line}`;
    else draft.prompt.push(line);
  }

  return { questions: drafts.map((draft) => toQuestion(draft, warnings)), warnings };
}
