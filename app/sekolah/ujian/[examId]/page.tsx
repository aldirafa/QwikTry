import type { Metadata } from 'next';
import { SchoolEditor } from '@/components/school/SchoolEditor';

export const metadata: Metadata = { title: 'Edit ujian' };

export default async function Page({ params }: PageProps<'/sekolah/ujian/[examId]'>) {
  return <SchoolEditor examId={(await params).examId} />;
}
