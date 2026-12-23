/** Bank soal: semua soal dari ujian yang boleh dibuka guru. Tidak ada salinan terpisah yang harus dirawat. */
import { newId } from './exam';
import type { Exam, Passage, Question, QuestionType } from './types';

export const MAX_RESULTS = 60;

export interface BankRef {
  examId: string;
  questionId: string;
}

export interface BankItem extends BankRef {
  examTitle: string;
  subject: string;
  /** Tanpa gambar, supaya daftar hasilnya ringan. */
  question: Question;
  hasImage: boolean;
}

export interface BankFilter {
  query: string;
  type: QuestionType | '';
  /** Ujian yang sedang diedit. */
  excludeExamId: string;
}

export interface Picked {
  questions: Question[];
  passages: Passage[];
}

function contents(q: Question): unknown {
  switch (q.type) {
    case 'single':
    case 'multi':
      return q.options.map((o) => o.text);
    case 'judgment':
      return q.statements.map((s) => s.text);
    case 'short':
      return q.accepted;
  }
}

/** Soal yang pernah disalin ke ujian lain cukup tampil sekali. */
export function uniqueItems(items: BankItem[]): BankItem[] {
  const seen = new Set<string>();
  return items.filter(({ question, hasImage }) => {
    const signature = JSON.stringify([question.type, question.prompt.trim(), contents(question), hasImage]);
    return !seen.has(signature) && seen.add(signature);
  });
}

export function searchBank(exams: Exam[], { query, type, excludeExamId }: BankFilter): BankItem[] {
  const needle = query.trim().toLowerCase();
  const items = exams
    .filter((exam) => exam.id !== excludeExamId)
    .flatMap((exam) =>
      exam.sections
        .flatMap((s) => s.questions)
        .filter((q) => q.prompt.trim() && (!type || q.type === type) && [q.prompt, exam.title, exam.subject].some((t) => t.toLowerCase().includes(needle)))
        .map((q) => ({
          examId: exam.id, questionId: q.id, examTitle: exam.title, subject: exam.subject, question: { ...q, image: undefined }, hasImage: q.image !== undefined,
        })),
    );
  return uniqueItems(items).slice(0, MAX_RESULTS);
}

/** Salin soal beserta teks bacaannya. Id-nya baru supaya tidak tertukar dengan soal asalnya. */
export function pickQuestions(exams: Exam[], refs: BankRef[]): Picked {
  const passages = new Map<string, Passage>();
  const questions = refs.flatMap(({ examId, questionId }): Question[] => {
    const exam = exams.find((e) => e.id === examId);
    const question = exam?.sections.flatMap((s) => s.questions).find((q) => q.id === questionId);
    if (!exam || !question) return [];
    const passage = exam.passages.find((p) => p.id === question.passageId);
    const key = `${examId}/${passage?.id}`;
    if (passage && !passages.has(key)) passages.set(key, { ...passage, id: newId() });
    return [{ ...question, id: newId(), passageId: passages.get(key)?.id }];
  });
  return { questions, passages: [...passages.values()] };
}

/** Tambahkan ke ujian. Teks bacaan yang isinya sudah ada dipakai lagi. */
export function addToExam(exam: Exam, sectionId: string, { questions, passages }: Picked): Exam {
  const known = new Map(passages.map((p) => [p.id, exam.passages.find((e) => e.title === p.title && e.body === p.body && e.image === p.image)?.id ?? p.id]));
  return {
    ...exam,
    passages: [...exam.passages, ...passages.filter((p) => known.get(p.id) === p.id)],
    sections: exam.sections.map((s) =>
      s.id === sectionId ? { ...s, questions: [...s.questions, ...questions.map((q) => (q.passageId ? { ...q, passageId: known.get(q.passageId) ?? q.passageId } : q))] } : s,
    ),
  };
}
