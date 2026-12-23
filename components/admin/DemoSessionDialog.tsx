'use client';

import { saveSession } from '@/lib/demo/store';
import { newId } from '@/lib/exam';
import { createToken } from '@/lib/session';
import type { Exam } from '@/lib/types';
import { SessionDialog, type OpenedSession, type SessionDraft } from './SessionDialog';

export function DemoSessionDialog({ exam, onClose }: { exam: Exam; onClose: () => void }) {
  async function create({ name, opensAt, closesAt, roster }: SessionDraft): Promise<OpenedSession> {
    const session = { id: newId(), exam, name: name || exam.title, token: createToken(), opensAt, closesAt, roster };
    saveSession(session);
    return { token: session.token, joinPath: '/peserta', boardHref: `/pengawas/${session.id}` };
  }
  return <SessionDialog title={exam.title} create={create} onClose={onClose} />;
}
