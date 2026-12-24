import { newId } from './exam';
import type { Exam, Question } from './types';

const FORMAT = 'qwiktry-exam';

export function serializeExam(exam: Exam): string {
  return JSON.stringify({ format: FORMAT, version: 1, exam }, null, 2);
}

/** Gambar tertanam, atau gambar bawaan demo. */
const SAFE_IMAGE = /^(data:image\/(png|jpeg|webp|gif);|\/demo\/[\w-]+\.svg$)/;

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string';
const isOptionalText = (v: unknown) => v === undefined || isText(v);
const isChoices = (v: unknown) => Array.isArray(v) && v.every((c) => isObject(c) && isText(c.id) && isText(c.text));
const isTexts = (v: unknown) => Array.isArray(v) && v.every(isText);

// Gambar hanya boleh tertanam di berkas, supaya HP peserta tidak memuat alamat luar.
const hasSafeImage = (v: Json) =>
  isOptionalText(v.imageAlt) && (v.image === undefined || (isText(v.image) && SAFE_IMAGE.test(v.image)));

function isQuestion(v: unknown): v is Question {
  if (!isObject(v) || !isText(v.id) || !isText(v.prompt) || typeof v.points !== 'number') return false;
  if (![v.passageId, v.explanation, v.draft].every(isOptionalText) || !hasSafeImage(v)) return false;
  switch (v.type) {
    case 'single':
      return isChoices(v.options) && isText(v.correctId);
    case 'multi':
      return isChoices(v.options) && isTexts(v.correctIds);
    case 'judgment':
      return (
        isTexts(v.labels) &&
        (v.labels as string[]).length === 2 &&
        isChoices(v.statements) &&
        (v.statements as Json[]).every((s) => typeof s.answer === 'boolean')
      );
    case 'short':
      return isTexts(v.accepted);
    default:
      return false;
  }
}

export function isExam(v: unknown): v is Exam {
  return (
    isObject(v) &&
    isText(v.title) &&
    isText(v.subject) &&
    [v.shuffleOptions, v.partialCredit, v.showReview].every((flag) => typeof flag === 'boolean') &&
    Array.isArray(v.passages) &&
    v.passages.every((p) => isObject(p) && isText(p.id) && isText(p.title) && isText(p.body) && isOptionalText(p.source) && hasSafeImage(p)) &&
    Array.isArray(v.sections) &&
    v.sections.length > 0 &&
    v.sections.every(
      (s) =>
        isObject(s) && isText(s.id) && isText(s.title) && typeof s.minutes === 'number' &&
        Array.isArray(s.questions) && s.questions.every(isQuestion),
    )
  );
}

/** Baca berkas ujian. Hasilnya selalu mendapat id baru supaya tidak menimpa ujian yang ada. */
export function parseExamFile(text: string): Exam {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Berkas ini bukan berkas ujian QwikTry.');
  }
  if (!isObject(data) || data.format !== FORMAT || !isExam(data.exam)) {
    throw new Error('Isi berkas tidak sesuai format ujian QwikTry.');
  }
  return { ...data.exam, id: newId() };
}
