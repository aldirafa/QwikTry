'use client';

import type { ExamConfig } from '@/lib/types';
import { ExamStateProvider, useExamState } from '@/hooks/useExamState';
import { IdentityForm } from './IdentityForm';
import { ExamShell } from './ExamShell';
import { ResultScreen } from '../result/ResultScreen';

function ExamAppInner({ exam }: { exam: ExamConfig }) {
  const { phase } = useExamState();

  if (phase === 'identity') return <IdentityForm exam={exam} />;
  if (phase === 'in-progress') return <ExamShell exam={exam} />;
  return <ResultScreen exam={exam} />;
}

export function ExamApp({ exam }: { exam: ExamConfig }) {
  return (
    <ExamStateProvider exam={exam}>
      <ExamAppInner exam={exam} />
    </ExamStateProvider>
  );
}
