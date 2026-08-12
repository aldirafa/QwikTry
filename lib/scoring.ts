import type { Answer, AnswerMap, Question } from './types';

interface PointResult {
  points: number;
  maxPoints: number;
}

function scoreSingle(
  question: Extract<Question, { type: 'single' }>,
  answer?: Extract<Answer, { type: 'single' }>,
): PointResult {
  const maxPoints = question.points ?? 1;
  const correct = answer?.selectedOptionId === question.correctOptionId;
  return { points: correct ? maxPoints : 0, maxPoints };
}

// Rights-minus-wrongs partial credit: each correctly selected option earns a
// point, each incorrectly selected option costs a point, floored at 0. This
// rewards partial answers while still penalizing indiscriminate over-selection.
function scoreMcma(
  question: Extract<Question, { type: 'mcma' }>,
  answer?: Extract<Answer, { type: 'mcma' }>,
): PointResult {
  const maxPoints = question.correctOptionIds.length;
  const correctSet = new Set(question.correctOptionIds);
  const selected = answer?.selectedOptionIds ?? [];
  let truePositives = 0;
  let falsePositives = 0;
  for (const id of selected) {
    if (correctSet.has(id)) truePositives += 1;
    else falsePositives += 1;
  }
  const points = Math.max(0, Math.min(maxPoints, truePositives - falsePositives));
  return { points, maxPoints };
}

// Each statement is independently judged, so each correctly-judged statement
// earns one point out of the total number of statements.
function scoreTableJudgment(
  question: Extract<Question, { type: 'table-judgment' }>,
  answer?: Extract<Answer, { type: 'table-judgment' }>,
): PointResult {
  const maxPoints = question.statements.length;
  let points = 0;
  for (const statement of question.statements) {
    if (answer?.judgments[statement.id] === question.correctJudgments[statement.id]) points += 1;
  }
  return { points, maxPoints };
}

export function scoreQuestion(question: Question, answer?: Answer): PointResult {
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
  points: number;
  maxPoints: number;
}

export interface ExamScore {
  results: QuestionResult[];
  earnedPoints: number;
  totalPoints: number;
  percent: number;
}

export function scoreExam(questions: Question[], answers: AnswerMap): ExamScore {
  const results: QuestionResult[] = questions.map((question) => {
    const { points, maxPoints } = scoreQuestion(question, answers[question.id]);
    return { question, answer: answers[question.id], points, maxPoints };
  });
  const earnedPoints = results.reduce((sum, r) => sum + r.points, 0);
  const totalPoints = results.reduce((sum, r) => sum + r.maxPoints, 0);
  return {
    results,
    earnedPoints,
    totalPoints,
    percent: totalPoints === 0 ? 0 : Math.round((earnedPoints / totalPoints) * 100),
  };
}
