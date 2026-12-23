'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { SessionList } from '@/components/monitor/SessionList';
import { Button, ButtonLink, Dialog, Loading } from '@/components/ui';
import { useDemo } from '@/hooks/useDemo';
import { deleteExam, resetDemo, saveExam } from '@/lib/demo/store';
import { downloadFile, fileSlug } from '@/lib/download';
import { allQuestions, blankExam, examProblems, totalMinutes } from '@/lib/exam';
import { parseExamFile, serializeExam } from '@/lib/exam-file';
import type { Exam } from '@/lib/types';
import { DemoSessionDialog } from './DemoSessionDialog';

export function AdminHome() {
  const state = useDemo();
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState<Exam | null>(null);
  const [deleting, setDeleting] = useState<Exam | null>(null);
  if (!state) return <Loading />;

  function create() {
    const exam = blankExam();
    saveExam(exam);
    router.push(`/admin/ujian/${exam.id}`);
  }

  async function importFiles(files: File[]) {
    const failures: string[] = [];
    for (const file of files) {
      try {
        saveExam(parseExamFile(await file.text()));
      } catch (cause) {
        failures.push(`${file.name}: ${(cause as Error).message}`);
      }
    }
    setError(failures.join(' '));
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Ujian dan latihan</h1>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => fileInput.current?.click()}>Impor berkas</Button>
          <Button tone="primary" onClick={create}>Buat ujian</Button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          multiple
          hidden
          onChange={(event) => {
            void importFiles([...(event.target.files ?? [])]);
            event.target.value = '';
          }}
        />
      </div>
      {error && <p role="alert" className="mt-3 font-semibold text-rose-deep">{error}</p>}

      <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">
        {state.exams.map((exam) => {
          const problems = examProblems(exam).length;
          return (
            <li key={exam.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
              <div className="min-w-0 flex-1 basis-64">
                <h2 className="text-lg">{exam.title || 'Tanpa judul'}</h2>
                <p className="text-soft">
                  {allQuestions(exam).length} soal, {totalMinutes(exam)} menit
                  {exam.sections.length > 1 && `, ${exam.sections.length} subtes`}
                </p>
                {problems > 0 && <p className="text-sm font-semibold text-rose-deep">{problems} hal perlu dilengkapi sebelum bisa dibuka</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button tone="ink" disabled={problems > 0} onClick={() => setOpening(exam)}>Buka sesi</Button>
                <ButtonLink href={`/admin/ujian/${exam.id}`}>Edit soal</ButtonLink>
                <Button onClick={() => downloadFile(`${fileSlug(exam.title)}.qwiktry.json`, serializeExam(exam), 'application/json')}>Ekspor</Button>
                <Button tone="danger" onClick={() => setDeleting(exam)}>Hapus</Button>
              </div>
            </li>
          );
        })}
        {state.exams.length === 0 && <li className="p-8 text-center text-soft">Belum ada ujian. Buat yang pertama, atau impor berkas QwikTry.</li>}
      </ul>

      <h2 className="mt-10 text-2xl">Sesi</h2>
      <SessionList />

      <div className="mt-10 flex flex-wrap items-center gap-4 text-sm text-soft">
        <p className="flex-1 basis-64">Semua yang kamu ubah di demo ini hanya tersimpan di browser ini. Guru lain tidak bisa melihatnya.</p>
        <Button onClick={resetDemo}>Kembalikan data demo</Button>
      </div>

      {opening && <DemoSessionDialog exam={opening} onClose={() => setOpening(null)} />}
      {deleting && (
        <Dialog title="Hapus ujian?" onClose={() => setDeleting(null)}>
          <p>
            <b>{deleting.title}</b> akan dihapus dari daftar. Sesi yang sudah dibuat tetap berjalan.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button onClick={() => setDeleting(null)}>Batal</Button>
            <Button
              tone="primary"
              onClick={() => {
                deleteExam(deleting.id);
                setDeleting(null);
              }}
            >
              Hapus ujian
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
