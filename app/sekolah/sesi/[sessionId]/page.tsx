import type { Metadata } from 'next';
import { SchoolBoardPage } from '@/components/school/SchoolBoardPage';

export const metadata: Metadata = { title: 'Papan pengawas' };

export default async function Page({ params }: PageProps<'/sekolah/sesi/[sessionId]'>) {
  return <SchoolBoardPage sessionId={(await params).sessionId} />;
}
