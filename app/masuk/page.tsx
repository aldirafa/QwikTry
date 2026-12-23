import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { LoginForm } from '@/components/school/LoginForm';
import { hasUsers } from '@/lib/server/akun';
import { hasDatabase } from '@/lib/server/db';
import { getSettings } from '@/lib/server/sekolah';
import { currentUser } from '@/lib/server/tamu';

export const metadata: Metadata = { title: 'Masuk' };

export default async function Page() {
  await connection();
  if (!hasDatabase()) redirect('/');
  if (await currentUser()) redirect('/sekolah');
  return <LoginForm firstRun={!(await hasUsers())} schoolName={(await getSettings()).schoolName} />;
}
