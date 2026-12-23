'use client';

import { use } from 'react';
import { ItemAnalysis } from '@/components/monitor/ItemAnalysis';
import { ButtonLink, Loading, Workspace } from '@/components/ui';
import { useNow } from '@/hooks/useBrowser';
import { useDemo } from '@/hooks/useDemo';
import { sessionRows } from '@/lib/demo/store';
import { analyzeItems } from '@/lib/item-analysis';

export default function Page({ params }: PageProps<'/pengawas/[sessionId]/analisis'>) {
  const { sessionId } = use(params);
  const state = useDemo();
  const now = useNow();
  const session = state?.sessions.find((s) => s.id === sessionId);
  const answers = state && session ? sessionRows(state, session, now).flatMap(({ attempt }) => (attempt && attempt.finishedAt !== null ? [attempt.answers] : [])) : [];
  return (
    <Workspace role="pengawas">
      {!state ? (
        <Loading />
      ) : session ? (
        <ItemAnalysis name={session.name} analysis={analyzeItems(session.exam, answers)} backHref={`/pengawas/${session.id}`} />
      ) : (
        <div className="py-12 text-center">
          <h1 className="text-2xl">Sesi ini tidak ada di browser ini</h1>
          <ButtonLink href="/pengawas" className="mt-4">Lihat semua sesi</ButtonLink>
        </div>
      )}
    </Workspace>
  );
}
