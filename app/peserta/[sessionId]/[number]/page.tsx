'use client';

import { use, useCallback } from 'react';
import { ExamRunner } from '@/components/exam/ExamRunner';
import { ResultView } from '@/components/exam/ResultView';
import { ButtonLink, Loading } from '@/components/ui';
import { useOnline } from '@/hooks/useBrowser';
import { useDemo } from '@/hooks/useDemo';
import { findAttempt, updateAttempt } from '@/lib/demo/store';
import { reportOf } from '@/lib/scoring';
import type { Attempt } from '@/lib/types';

export default function Page({ params }: PageProps<'/peserta/[sessionId]/[number]'>) {
  const { sessionId, number: rawNumber } = use(params);
  const number = decodeURIComponent(rawNumber);
  const state = useDemo();
  const online = useOnline();
  const update = useCallback(
    (change: (attempt: Attempt) => Attempt) => updateAttempt(sessionId, number, (a) => (a.finishedAt === null ? change(a) : a)),
    [sessionId, number],
  );
  if (!state) return <Loading />;

  const session = state.sessions.find((s) => s.id === sessionId);
  const attempt = findAttempt(state, sessionId, number);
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
    <ExamRunner
      exam={session.exam}
      attempt={attempt}
      update={update}
      notice={!online && 'Internet terputus. Lanjutkan saja, jawabanmu tersimpan di perangkat ini.'}
    />
  ) : (
    <ResultView
      title={session.exam.title}
      attempt={attempt}
      report={reportOf(session.exam, attempt.answers)}
      review={session.exam.showReview ? session.exam : null}
    >
      <ButtonLink href="/" tone="ink">Kembali ke halaman utama</ButtonLink>
      <ButtonLink href={`/pengawas/${attempt.sessionId}`}>Lihat di papan pengawas</ButtonLink>
    </ResultView>
  );
}
