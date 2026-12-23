import { allQuestions } from './exam';
import type { Answer, Answers, Exam, Question } from './types';

const round = (value: number) => Math.round(value * 100) / 100;

/** Samakan penulisan isian: spasi, huruf besar, dan koma desimal tidak memengaruhi nilai. */
export function normalizeShort(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/(\d),(\d)/g, '$1.$2');
}

/** Bagian yang benar, dari 0 sampai 1. */
function correctness(question: Question, answer: Answer | undefined): number {
  if (answer === undefined) return 0;
  switch (question.type) {
    case 'single':
      return answer === question.correctId ? 1 : 0;
    case 'multi': {
      if (!Array.isArray(answer)) return 0;
      const hits = answer.filter((id) => question.correctIds.includes(id)).length;
      // Pilihan salah mengurangi nilai, supaya mencentang semuanya tidak menguntungkan.
      return Math.max(0, (hits - (answer.length - hits)) / question.correctIds.length);
    }
    case 'judgment': {
      if (typeof answer === 'string' || Array.isArray(answer)) return 0;
      const hits = question.statements.filter((s) => answer[s.id] === s.answer).length;
      return hits / question.statements.length;
    }
    case 'short':
      return typeof answer === 'string' &&
        answer.trim() !== '' &&
        question.accepted.some((a) => normalizeShort(a) === normalizeShort(answer))
        ? 1
        : 0;
  }
}

export function scoreQuestion(question: Question, answer: Answer | undefined, partialCredit: boolean): number {
  const ratio = correctness(question, answer);
  return round((partialCredit || ratio === 1 ? ratio : 0) * question.points);
}

export interface Score {
  earned: number;
  total: number;
  percent: number;
}

export function scoreExam(exam: Exam, answers: Answers, questions = allQuestions(exam)): Score {
  const earned = round(questions.reduce((sum, q) => sum + scoreQuestion(q, answers[q.id], exam.partialCredit), 0));
  const total = round(questions.reduce((sum, q) => sum + q.points, 0));
  return { earned, total, percent: total === 0 ? 0 : Math.round((earned / total) * 100) };
}

export interface Report {
  score: Score;
  sections: { id: string; title: string; score: Score }[];
}

export function reportOf(exam: Exam, answers: Answers): Report {
  return {
    score: scoreExam(exam, answers),
    sections: exam.sections.map(({ id, title, questions }) => ({ id, title, score: scoreExam(exam, answers, questions) })),
  };
}
