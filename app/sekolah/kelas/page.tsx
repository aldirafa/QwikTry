import type { Metadata } from 'next';
import { ClassesPage } from '@/components/school/ClassesPage';

export const metadata: Metadata = { title: 'Kelas' };

export default function Page() {
  return <ClassesPage />;
}
