export type OptionId = 'A' | 'B' | 'C' | 'D' | 'E';

export interface PassageImage {
  src: string;
  alt: string;
  caption?: string;
}

export interface Passage {
  id: string;
  title: string;
  source?: string;
  paragraphs: string[];
  image?: PassageImage;
}

interface BaseQuestion {
  id: string;
  number: number;
  passageId: string;
  prompt: string;
  instruction: string;
}

export interface SingleChoiceQuestion extends BaseQuestion {
  type: 'single';
  options: { id: OptionId; text: string }[];
  correctOptionId: OptionId;
}

export interface MultiChoiceQuestion extends BaseQuestion {
  type: 'mcma';
  options: { id: OptionId; text: string }[];
  correctOptionIds: OptionId[];
}

export type JudgmentLabelKind = 'correct-incorrect' | 'true-false' | 'yes-no';

export const JUDGMENT_LABELS: Record<JudgmentLabelKind, [string, string]> = {
  'correct-incorrect': ['Correct', 'Incorrect'],
  'true-false': ['True', 'False'],
  'yes-no': ['Yes', 'No'],
};

export interface TableJudgmentQuestion extends BaseQuestion {
  type: 'table-judgment';
  labelKind: JudgmentLabelKind;
  statements: { id: string; text: string }[];
  correctJudgments: Record<string, boolean>;
}

export type Question = SingleChoiceQuestion | MultiChoiceQuestion | TableJudgmentQuestion;

export interface ExamConfig {
  title: string;
  durationMinutes: number;
  passages: Passage[];
  questions: Question[];
}

export type Answer =
  | { type: 'single'; selectedOptionId: OptionId | null }
  | { type: 'mcma'; selectedOptionIds: OptionId[] }
  | { type: 'table-judgment'; judgments: Record<string, boolean | null> };

export type AnswerMap = Record<string, Answer>;

export interface StudentIdentity {
  name: string;
  kelas: string;
}

export type ExamPhase = 'identity' | 'in-progress' | 'submitted';

export function emptyAnswerFor(question: Question): Answer {
  switch (question.type) {
    case 'single':
      return { type: 'single', selectedOptionId: null };
    case 'mcma':
      return { type: 'mcma', selectedOptionIds: [] };
    case 'table-judgment': {
      const judgments: Record<string, boolean | null> = {};
      for (const s of question.statements) judgments[s.id] = null;
      return { type: 'table-judgment', judgments };
    }
  }
}

export function isQuestionAnswered(question: Question, answer: Answer | undefined): boolean {
  if (!answer) return false;
  switch (question.type) {
    case 'single':
      return answer.type === 'single' && answer.selectedOptionId !== null;
    case 'mcma':
      return answer.type === 'mcma' && answer.selectedOptionIds.length > 0;
    case 'table-judgment':
      return (
        answer.type === 'table-judgment' &&
        question.statements.every((s) => answer.judgments[s.id] !== null && answer.judgments[s.id] !== undefined)
      );
  }
}
