'use client';

import { use } from 'react';
import { ExamRunner } from '@/components/exam/ExamRunner';
import { ResultView } from '@/components/exam/ResultView';
import { ButtonLink, Loading } from '@/components/ui';
import { useDemo } from '@/hooks/useDemo';
import { findAttempt } from '@/lib/demo/store';

export default function Page({ params }: PageProps<'/peserta/[sessionId]/[number]'>) {
  const { sessionId, number } = use(params);
  const state = useDemo();
  if (!state) return <Loading />;

  const session = state.sessions.find((s) => s.id === sessionId);
  const attempt = findAttempt(state, sessionId, decodeURIComponent(number));
  if (!session || !attempt) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-2xl">Ujian tidak ditemukan di browser ini</h1>
        <p className="mt-2 text-soft">Masuk lagi dengan nomor peserta dan token.</p>
        <ButtonLink href="/peserta" tone="primary" className="mt-5">Masuk ujian</ButtonLink>
      </main>
    );
  }
  return attempt.finishedAt === null ? (
    <ExamRunner session={session} attempt={attempt} />
  ) : (
    <ResultView exam={session.exam} attempt={attempt} />
  );
}
