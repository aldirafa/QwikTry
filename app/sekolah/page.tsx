import type { Metadata } from 'next';
import { SchoolHome } from '@/components/school/SchoolHome';

export const metadata: Metadata = { title: 'Ujian' };

export default function Page() {
  return <SchoolHome />;
}
