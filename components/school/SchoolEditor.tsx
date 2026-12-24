'use client';

import { useEffect, useRef, useState } from 'react';
import type { Bank } from '@/components/admin/BankDialog';
import { ExamEditor } from '@/components/admin/ExamEditor';
import { ButtonLink, Loading } from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';
import type { ExamDraft } from '@/lib/school';
import { callSchool } from '@/lib/school-api';
import type { Exam } from '@/lib/types';
import { useAiAllowed } from './SchoolShell';
import { SchoolSessionDialog } from './SchoolSessionDialog';

const SAVE_DELAY = 800;

const bank: Bank = {
  search: (filter) => callSchool('bank-cari', filter),
  pick: (refs) => callSchool('bank-ambil', { refs }),
};

/** Simpan otomatis, satu per satu, supaya nomor revisinya selalu berurutan. */
function useDraft(initial: ExamDraft) {
  const [exam, setExam] = useState(initial.exam);
  const [status, setStatus] = useState<'saved' | 'saving' | 'failed'>('saved');
  const [error, setError] = useState('');
  const work = useRef({ exam: initial.exam, rev: initial.rev, dirty: false, sending: false, timer: undefined as ReturnType<typeof setTimeout> | undefined });

  async function send() {
    const draft = work.current;
    if (draft.sending || !draft.dirty) return;
    draft.sending = true;
    draft.dirty = false;
    try {
      const { rev } = await callSchool<{ rev: number }>('ujian-simpan', { exam: draft.exam, rev: draft.rev });
      draft.rev = rev;
      setError('');
      setStatus(draft.dirty ? 'saving' : 'saved');
    } catch (cause) {
      draft.dirty = true;
      setError((cause as Error).message);
      setStatus('failed');
      return;
    } finally {
      draft.sending = false;
    }
    if (draft.dirty) await send();
  }

  function save(next: Exam) {
    const draft = work.current;
    draft.exam = next;
    draft.dirty = true;
    setExam(next);
    setStatus((current) => (current === 'failed' ? current : 'saving'));
    clearTimeout(draft.timer);
    draft.timer = setTimeout(() => void send(), SAVE_DELAY);
  }

  useEffect(() => {
    const draft = work.current;
    const warn = (event: BeforeUnloadEvent) => {
      if (draft.dirty || draft.sending) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      // Berpindah halaman di dalam QwikTry tidak memicu beforeunload, jadi kirim sisanya sekarang.
      clearTimeout(draft.timer);
      if (draft.dirty && !draft.sending) void callSchool('ujian-simpan', { exam: draft.exam, rev: draft.rev }).catch(() => {});
    };
  }, []);

  return { exam, status, error, save };
}

function Editor({ draft }: { draft: ExamDraft }) {
  const { exam, status, error, save } = useDraft(draft);
  const text = { saved: 'Semua perubahan tersimpan.', saving: 'Menyimpan…', failed: `Belum tersimpan. ${error}` };
  return (
    <ExamEditor
      exam={exam}
      save={save}
      bank={bank}
      aiAllowed={useAiAllowed()}
      backHref="/sekolah"
      status={text[status]}
      failed={status === 'failed'}
      sessionDialog={(close) => <SchoolSessionDialog examId={exam.id} title={exam.title} onClose={close} />}
      canOpen={status === 'saved'}
    />
  );
}

export function SchoolEditor({ examId }: { examId: string }) {
  const { data, error } = useSchool<ExamDraft>('ujian-ambil', examId);
  if (data) return <Editor draft={data} />;
  if (!error) return <Loading />;
  return (
    <div className="py-12 text-center">
      <h1 className="text-2xl">{error}</h1>
      <ButtonLink href="/sekolah" className="mt-4">Lihat semua ujian</ButtonLink>
    </div>
  );
}
