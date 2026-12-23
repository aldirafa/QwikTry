import type { Metadata } from 'next';
import { AdminHome } from '@/components/admin/AdminHome';
import { Workspace } from '@/components/ui';

export const metadata: Metadata = { title: 'Admin' };

export default function Page() {
  return (
    <Workspace role="admin">
      <AdminHome />
    </Workspace>
  );
}
