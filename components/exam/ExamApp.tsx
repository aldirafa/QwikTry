'use client';

import type { ExamConfig } from '@/lib/types';
import { ExamStateProvider, useExamState } from '@/hooks/useExamState';
import { IdentityForm } from './IdentityForm';
import { ExamShell } from './ExamShell';
import { ResultScreen } from '../result/ResultScreen';

function ExamAppInner({ examPackages }: { examPackages: ExamConfig[] }) {
  const { phase, activeExam } = useExamState();

  if (phase === 'in-progress' && activeExam) return <ExamShell exam={activeExam} />;
  if (phase === 'submitted' && activeExam) return <ResultScreen exam={activeExam} />;
  return <IdentityForm examPackages={examPackages} />;
}

export function ExamApp({ examPackages }: { examPackages: ExamConfig[] }) {
  return (
    <ExamStateProvider examPackages={examPackages}>
      <ExamAppInner examPackages={examPackages} />
    </ExamStateProvider>
  );
}
