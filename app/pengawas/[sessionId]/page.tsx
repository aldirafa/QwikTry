'use client';

import { use } from 'react';
import { DemoBoard } from '@/components/monitor/DemoBoard';
import { ButtonLink, Loading, Workspace } from '@/components/ui';
import { useDemo } from '@/hooks/useDemo';

export default function Page({ params }: PageProps<'/pengawas/[sessionId]'>) {
  const { sessionId } = use(params);
  const state = useDemo();
  const session = state?.sessions.find((s) => s.id === sessionId);
  return (
    <Workspace role="pengawas">
      {!state ? (
        <Loading />
      ) : session ? (
        <DemoBoard state={state} session={session} />
      ) : (
        <div className="py-12 text-center">
          <h1 className="text-2xl">Sesi ini tidak ada di browser ini</h1>
          <ButtonLink href="/pengawas" className="mt-4">Lihat semua sesi</ButtonLink>
        </div>
      )}
    </Workspace>
  );
}
