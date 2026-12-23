import { redirect } from 'next/navigation';
import { SchoolShell } from '@/components/school/SchoolShell';
import { getSettings } from '@/lib/server/sekolah';
import { currentUser } from '@/lib/server/tamu';

/** Hanya mengatur tampilan. Hak akses yang sebenarnya diperiksa di setiap panggilan ke /api/sekolah. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect('/masuk');
  return <SchoolShell user={user} schoolName={(await getSettings()).schoolName}>{children}</SchoolShell>;
}
