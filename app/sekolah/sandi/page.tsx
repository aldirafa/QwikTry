import type { Metadata } from 'next';
import { PasswordForm } from '@/components/school/PasswordForm';

export const metadata: Metadata = { title: 'Ganti kata sandi' };

export default function Page() {
  return <PasswordForm />;
}
