import type { Answer, AnswerMap, Question } from '@/lib/types';
import type { ExamStep } from '@/lib/exam-steps';
import { PassageView } from './PassageView';
import { QuestionRenderer } from './QuestionRenderer';

export function StepView({
  step,
  answers,
  onAnswerChange,
  shuffleSeed,
}: {
  step: ExamStep;
  answers: AnswerMap;
  onAnswerChange: (questionId: string, answer: Answer) => void;
  shuffleSeed: number;
}) {
  const questionList = (
    <>
      {step.questions.map((question: Question) => (
        <QuestionRenderer
          key={question.id}
          question={question}
          answer={answers[question.id]}
          onChange={(answer) => onAnswerChange(question.id, answer)}
          shuffleSeed={shuffleSeed}
        />
      ))}
    </>
  );

  if (!step.passage) {
    return <div className="mx-auto max-w-3xl space-y-4">{questionList}</div>;
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto lg:pr-2">
        <PassageView passage={step.passage} />
      </div>
      <div className="space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto lg:pr-2">
        {questionList}
      </div>
    </div>
  );
}
