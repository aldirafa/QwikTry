import type { Exam, Paper, PaperQuestion, Question } from './types';

function withoutKeys(question: Question): PaperQuestion {
  const { id, passageId, prompt, image, imageAlt, points } = question;
  const base = { id, passageId, prompt, image, imageAlt, points };
  // Bidang yang boleh keluar ditulis satu per satu, supaya bidang baru tidak bocor tanpa sengaja.
  switch (question.type) {
    case 'single':
    case 'multi':
      return { ...base, type: question.type, options: question.options.map(({ id, text }) => ({ id, text })) };
    case 'judgment':
      return { ...base, type: question.type, labels: question.labels, statements: question.statements.map(({ id, text }) => ({ id, text })) };
    case 'short':
      return { ...base, type: question.type };
  }
}

export function toPaper(exam: Exam): Paper {
  return { ...exam, sections: exam.sections.map((s) => ({ ...s, questions: s.questions.map(withoutKeys) })) };
}
