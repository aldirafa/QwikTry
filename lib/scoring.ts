import type { Answer, AnswerMap, Question } from './types';

function scoreSingle(
  question: Extract<Question, { type: 'single' }>,
  answer?: Extract<Answer, { type: 'single' }>,
): boolean {
  return answer?.selectedOptionId === question.correctOptionId;
}

function scoreMcma(
  question: Extract<Question, { type: 'mcma' }>,
  answer?: Extract<Answer, { type: 'mcma' }>,
): boolean {
  const selected = new Set(answer?.selectedOptionIds ?? []);
  const correct = new Set(question.correctOptionIds);
  if (selected.size !== correct.size) return false;
  for (const id of selected) if (!correct.has(id)) return false;
  return true;
}

function scoreTableJudgment(
  question: Extract<Question, { type: 'table-judgment' }>,
  answer?: Extract<Answer, { type: 'table-judgment' }>,
): boolean {
  return question.statements.every(
    (s) => answer?.judgments[s.id] === question.correctJudgments[s.id],
  );
}

export function isCorrect(question: Question, answer?: Answer): boolean {
  switch (question.type) {
    case 'single':
      return scoreSingle(question, answer?.type === 'single' ? answer : undefined);
    case 'mcma':
      return scoreMcma(question, answer?.type === 'mcma' ? answer : undefined);
    case 'table-judgment':
      return scoreTableJudgment(question, answer?.type === 'table-judgment' ? answer : undefined);
  }
}

export interface QuestionResult {
  question: Question;
  answer: Answer | undefined;
  correct: boolean;
}

export interface ExamScore {
  results: QuestionResult[];
  correctCount: number;
  total: number;
  percent: number;
}

export function scoreExam(questions: Question[], answers: AnswerMap): ExamScore {
  const results: QuestionResult[] = questions.map((question) => ({
    question,
    answer: answers[question.id],
    correct: isCorrect(question, answers[question.id]),
  }));
  const correctCount = results.filter((r) => r.correct).length;
  const total = questions.length;
  return {
    results,
    correctCount,
    total,
    percent: total === 0 ? 0 : Math.round((correctCount / total) * 100),
  };
}
