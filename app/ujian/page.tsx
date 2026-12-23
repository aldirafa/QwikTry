import type { Metadata } from 'next';
import { ExamDevice } from '@/components/exam/ExamDevice';

export const metadata: Metadata = { title: 'Ujian' };

export default function Page() {
  return <ExamDevice />;
}
