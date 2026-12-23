'use client';

import { SessionDialog, type OpenedSession, type SessionDraft } from '@/components/admin/SessionDialog';
import { useSchool } from '@/hooks/useSchool';
import type { Person, SchoolClass } from '@/lib/school';
import { callSchool } from '@/lib/school-api';
import { useUser } from './SchoolShell';

export function SchoolSessionDialog({ examId, title, onClose }: { examId: string; title: string; onClose: () => void }) {
  const user = useUser();
  const classes = useSchool<SchoolClass[]>('kelas-daftar').data;
  const staff = useSchool<Person[]>('staf-daftar').data;
  async function create(draft: SessionDraft): Promise<OpenedSession> {
    const { id, token } = await callSchool<{ id: string; token: string }>('sesi-buka', { ...draft, examId });
    return { token, joinPath: '/ujian', boardHref: `/sekolah/sesi/${id}` };
  }
  return <SessionDialog title={title} create={create} onClose={onClose} classes={classes ?? []} staff={staff?.filter((p) => p.id !== user.id) ?? []} />;
}
