import type { Answer, Exam, PaperQuestion, Question, QuestionType } from './types';

export const QUESTION_TYPES: Record<QuestionType, { label: string; instruction: string }> = {
  single: { label: 'Pilihan ganda', instruction: 'Pilih satu jawaban yang benar.' },
  multi: { label: 'Pilihan ganda kompleks', instruction: 'Pilih semua jawaban yang benar. Jawaban benar lebih dari satu.' },
  judgment: { label: 'Benar/Salah', instruction: 'Pilih satu untuk setiap pernyataan.' },
  short: { label: 'Isian singkat', instruction: 'Ketik jawaban singkat.' },
};

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function allQuestions<Q>(exam: { sections: { questions: Q[] }[] }): Q[] {
  return exam.sections.flatMap((section) => section.questions);
}

export function totalMinutes(exam: { sections: { minutes: number }[] }): number {
  return exam.sections.reduce((sum, section) => sum + section.minutes, 0);
}

export function isAnswered(question: PaperQuestion, answer: Answer | undefined): boolean {
  if (answer === undefined) return false;
  if (typeof answer === 'string') return answer.trim() !== '';
  if (Array.isArray(answer)) return answer.length > 0;
  return question.type === 'judgment' && question.statements.every((s) => answer[s.id] !== undefined);
}

/** Kunci dalam bentuk singkat untuk daftar soal, misalnya "A, C". */
export function keyText(question: Question): string {
  switch (question.type) {
    case 'single':
    case 'multi': {
      const ids = question.type === 'single' ? [question.correctId] : question.correctIds;
      return question.options.flatMap((o, i) => (ids.includes(o.id) ? [LETTERS[i]] : [])).join(', ');
    }
    case 'judgment':
      return question.statements.map((s) => question.labels[s.answer ? 0 : 1]).join(', ');
    case 'short':
      return question.accepted.join(' atau ');
  }
}

export function blankQuestion(type: QuestionType, from?: Question): Question {
  const base = {
    id: from?.id ?? newId(),
    passageId: from?.passageId,
    prompt: from?.prompt ?? '',
    image: from?.image,
    imageAlt: from?.imageAlt,
    points: from?.points ?? 1,
    explanation: from?.explanation,
    draft: from?.draft,
  };
  const previous =
    from?.type === 'single' || from?.type === 'multi'
      ? from.options
      : from?.type === 'judgment'
        ? from.statements.map(({ id, text }) => ({ id, text }))
        : [];
  const choices = (min: number) =>
    previous.length ? previous : Array.from({ length: min }, () => ({ id: newId(), text: '' }));

  switch (type) {
    case 'single': {
      const correctId = from?.type === 'multi' ? (from.correctIds[0] ?? '') : '';
      return { ...base, type, options: choices(5), correctId };
    }
    case 'multi': {
      const correctIds = from?.type === 'single' && from.correctId ? [from.correctId] : [];
      return { ...base, type, options: choices(5), correctIds };
    }
    case 'judgment':
      return {
        ...base,
        type,
        labels: ['Benar', 'Salah'],
        statements: choices(3).map((choice) => ({ ...choice, answer: true })),
      };
    case 'short':
      return { ...base, type, accepted: [] };
  }
}

export function blankExam(): Exam {
  return {
    id: newId(),
    title: 'Ujian baru',
    subject: '',
    passages: [],
    sections: [{ id: newId(), title: 'Bagian 1', minutes: 30, questions: [] }],
    shuffleOptions: true,
    partialCredit: true,
    showReview: true,
  };
}

export function questionProblem(question: Question): string | null {
  if (!question.prompt.trim()) return 'pertanyaannya masih kosong';
  if (!(question.points > 0)) return 'bobotnya harus lebih dari 0';
  switch (question.type) {
    case 'single':
    case 'multi': {
      if (question.options.length < 2) return 'butuh minimal 2 pilihan';
      if (question.options.some((o) => !o.text.trim())) return 'ada pilihan yang masih kosong';
      const ids = question.options.map((o) => o.id);
      if (question.type === 'single' && !ids.includes(question.correctId)) return 'kunci jawabannya belum dipilih';
      if (question.type === 'multi' && question.correctIds.filter((id) => ids.includes(id)).length < 2)
        return 'butuh minimal 2 kunci jawaban';
      return null;
    }
    case 'judgment':
      if (question.statements.length === 0) return 'belum ada pernyataan';
      return question.statements.some((s) => !s.text.trim()) ? 'ada pernyataan yang masih kosong' : null;
    case 'short':
      return question.accepted.some((a) => a.trim()) ? null : 'jawaban yang diterima belum diisi';
  }
}

/** Daftar hal yang harus dibereskan guru sebelum ujian bisa dibuka. */
export function examProblems(exam: Exam): string[] {
  const problems: string[] = [];
  if (!exam.title.trim()) problems.push('Judul ujian masih kosong.');
  let number = 0;
  for (const section of exam.sections) {
    if (!(section.minutes > 0)) problems.push(`Durasi ${section.title} harus lebih dari 0 menit.`);
    if (section.questions.length === 0) problems.push(`${section.title} belum punya soal.`);
    for (const question of section.questions) {
      number += 1;
      const problem = questionProblem(question) ?? (question.draft === undefined ? null : 'draf AI belum disetujui');
      if (problem) problems.push(`Soal ${number}: ${problem}.`);
    }
  }
  return problems;
}
