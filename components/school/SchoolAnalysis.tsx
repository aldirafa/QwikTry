'use client';

import { ItemAnalysis } from '@/components/monitor/ItemAnalysis';
import { ButtonLink, Loading } from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';
import type { SessionAnalysis } from '@/lib/school';

export function SchoolAnalysis({ sessionId }: { sessionId: string }) {
  const { data, error } = useSchool<SessionAnalysis>('sesi-analisis', sessionId);
  if (data) return <ItemAnalysis {...data} backHref={`/sekolah/sesi/${sessionId}`} />;
  if (!error) return <Loading />;
  return (
    <div className="py-12 text-center">
      <h1 className="text-2xl">{error}</h1>
      <ButtonLink href="/sekolah" className="mt-4">Lihat semua sesi</ButtonLink>
    </div>
  );
}
