'use client';

import { use } from 'react';
import { DemoEditor } from '@/components/admin/DemoEditor';
import { ButtonLink, Loading, Workspace } from '@/components/ui';
import { useDemo } from '@/hooks/useDemo';

export default function Page({ params }: PageProps<'/admin/ujian/[examId]'>) {
  const { examId } = use(params);
  const state = useDemo();
  const exam = state?.exams.find((e) => e.id === examId);
  return (
    <Workspace role="admin">
      {!state ? (
        <Loading />
      ) : exam ? (
        <DemoEditor exam={exam} />
      ) : (
        <div className="py-12 text-center">
          <h1 className="text-2xl">Ujian ini tidak ada di browser ini</h1>
          <ButtonLink href="/admin" className="mt-4">Lihat semua ujian</ButtonLink>
        </div>
      )}
    </Workspace>
  );
}
