import type { Metadata } from 'next';
import { AccountsPage } from '@/components/school/AccountsPage';

export const metadata: Metadata = { title: 'Akun dan data' };

export default function Page() {
  return <AccountsPage />;
}
