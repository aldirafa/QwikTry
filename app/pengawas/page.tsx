import type { Metadata } from 'next';
import { SessionList } from '@/components/monitor/SessionList';
import { Workspace } from '@/components/ui';

export const metadata: Metadata = { title: 'Pengawas' };

export default function Page() {
  return (
    <Workspace role="pengawas">
      <h1 className="text-3xl">Pilih sesi yang diawasi</h1>
      <SessionList />
    </Workspace>
  );
}
