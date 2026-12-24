import type { Metadata } from 'next';
import { SchoolAnalysis } from '@/components/school/SchoolAnalysis';

export const metadata: Metadata = { title: 'Analisis soal' };

export default async function Page({ params }: PageProps<'/sekolah/sesi/[sessionId]/analisis'>) {
  return <SchoolAnalysis sessionId={(await params).sessionId} />;
}
