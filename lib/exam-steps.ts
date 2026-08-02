import type { ExamConfig, Passage, Question } from './types';

export interface ExamStep {
  passage?: Passage;
  questions: Question[];
}

const STANDALONE_CHUNK_SIZE = 5;

function byNumber(a: Question, b: Question): number {
  return a.number - b.number;
}

export function buildSteps(exam: ExamConfig): ExamStep[] {
  const steps: ExamStep[] = exam.passages.map((passage) => ({
    passage,
    questions: exam.questions.filter((q) => q.passageId === passage.id).sort(byNumber),
  }));

  const standalone = exam.questions.filter((q) => !q.passageId).sort(byNumber);
  for (let i = 0; i < standalone.length; i += STANDALONE_CHUNK_SIZE) {
    steps.push({ questions: standalone.slice(i, i + STANDALONE_CHUNK_SIZE) });
  }

  return steps;
}
