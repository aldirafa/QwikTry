'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { StaffPicker } from '@/components/admin/StaffPicker';
import { Button, ButtonLink, Dialog, Loading } from '@/components/ui';
import { useAction, useSchool } from '@/hooks/useSchool';
import { downloadFile, fileSlug } from '@/lib/download';
import { blankExam } from '@/lib/exam';
import { parseExamFile, serializeExam } from '@/lib/exam-file';
import type { ExamDraft, ExamItem, Person } from '@/lib/school';
import { callSchool } from '@/lib/school-api';
import { SchoolSessionDialog } from './SchoolSessionDialog';
import { useUser } from './SchoolShell';
import { SessionTable } from './SessionTable';

function ShareDialog({ exam, onClose }: { exam: ExamItem; onClose: () => void }) {
  const { data: staff } = useSchool<Person[]>('staf-daftar');
  const [chosen, setChosen] = useState(exam.shared.map((p) => p.id));
  const { busy, error, run } = useAction();
  return (
    <Dialog title={`Bagikan: ${exam.title}`} onClose={onClose}>
      {staff ? (
        <StaffPicker
          label="Guru yang boleh mengedit"
          hint="Mereka bisa melihat semua soal dan kuncinya, mengedit, dan membuka sesi sendiri."
          people={staff.filter((p) => p.role !== 'pengawas' && p.id !== exam.owner.id)}
          chosen={chosen}
          onChange={setChosen}
        />
      ) : (
        <Loading />
      )}
      {error && <p role="alert" className="mt-3 font-semibold text-rose-deep">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose}>Batal</Button>
        <Button
          tone="primary"
          disabled={busy || !staff}
          onClick={() =>
            void run(async () => {
              await callSchool('ujian-bagi', { id: exam.id, userIds: chosen });
              onClose();
            })
          }
        >
          Simpan
        </Button>
      </div>
    </Dialog>
  );
}

function ExamList() {
  const user = useUser();
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const { data: exams, error: loadError, reload } = useSchool<ExamItem[]>('ujian-daftar');
  const { busy, error, run } = useAction();
  const [dialog, setDialog] = useState<{ kind: 'open' | 'share' | 'delete'; exam: ExamItem } | null>(null);
  const close = () => {
    setDialog(null);
    reload();
  };

  const create = () =>
    run(async () => {
      const exam = blankExam();
      await callSchool('ujian-simpan', { exam, rev: 0 });
      router.push(`/sekolah/ujian/${exam.id}`);
    });

  const importFiles = (files: File[]) =>
    run(async () => {
      const failures: string[] = [];
      for (const file of files) {
        try {
          await callSchool('ujian-simpan', { exam: parseExamFile(await file.text()), rev: 0 });
        } catch (cause) {
          failures.push(`${file.name}: ${(cause as Error).message}`);
        }
      }
      reload();
      if (failures.length > 0) throw new Error(failures.join(' '));
    });

  const exportExam = (item: ExamItem) =>
    run(async () => {
      const { exam } = await callSchool<ExamDraft>('ujian-ambil', { id: item.id });
      downloadFile(`${fileSlug(exam.title)}.qwiktry.json`, serializeExam(exam), 'application/json');
    });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Ujian dan latihan</h1>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => fileInput.current?.click()}>Impor berkas</Button>
          <Button tone="primary" disabled={busy} onClick={create}>Buat ujian</Button>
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
      {(error || loadError) && <p role="alert" className="mt-3 font-semibold text-rose-deep">{error || loadError}</p>}

      {!exams && !loadError && <Loading />}
      {exams && (
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">
          {exams.map((exam) => {
            const mine = exam.owner.id === user.id || user.role === 'admin';
            return (
              <li key={exam.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
                <div className="min-w-0 flex-1 basis-64">
                  <h2 className="text-lg">{exam.title || 'Tanpa judul'}</h2>
                  <p className="text-soft">
                    {exam.questions} soal, {exam.minutes} menit
                    {exam.sections > 1 && `, ${exam.sections} subtes`}
                  </p>
                  {(exam.owner.id !== user.id || exam.shared.length > 0) && (
                    <p className="text-sm text-soft">
                      {exam.owner.id === user.id ? `Dibagikan ke ${exam.shared.map((p) => p.name).join(', ')}` : `Milik ${exam.owner.name}`}
                    </p>
                  )}
                  {exam.problems > 0 && <p className="text-sm font-semibold text-rose-deep">{exam.problems} hal perlu dilengkapi sebelum bisa dibuka</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button tone="ink" disabled={exam.problems > 0} onClick={() => setDialog({ kind: 'open', exam })}>Buka sesi</Button>
                  <ButtonLink href={`/sekolah/ujian/${exam.id}`}>Edit soal</ButtonLink>
                  {mine && <Button onClick={() => setDialog({ kind: 'share', exam })}>Bagikan</Button>}
                  <Button disabled={busy} onClick={() => void exportExam(exam)}>Ekspor</Button>
                  {mine && <Button tone="danger" onClick={() => setDialog({ kind: 'delete', exam })}>Hapus</Button>}
                </div>
              </li>
            );
          })}
          {exams.length === 0 && <li className="p-8 text-center text-soft">Belum ada ujian. Buat yang pertama, atau impor berkas QwikTry.</li>}
        </ul>
      )}

      {dialog?.kind === 'open' && <SchoolSessionDialog examId={dialog.exam.id} title={dialog.exam.title} onClose={close} />}
      {dialog?.kind === 'share' && <ShareDialog exam={dialog.exam} onClose={close} />}
      {dialog?.kind === 'delete' && (
        <Dialog title="Hapus ujian?" onClose={close}>
          <p><b>{dialog.exam.title}</b> akan dihapus untuk semua guru yang memakainya. Sesi yang sudah dibuat tetap berjalan.</p>
          <div className="mt-5 flex justify-end gap-2">
            <Button onClick={close}>Batal</Button>
            <Button
              tone="primary"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await callSchool('ujian-hapus', { id: dialog.exam.id });
                  close();
                })
              }
            >
              Hapus ujian
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export function SchoolHome() {
  const user = useUser();
  if (user.role === 'pengawas') {
    return (
      <>
        <h1 className="text-3xl">Pilih sesi yang diawasi</h1>
        <SessionTable />
      </>
    );
  }
  return (
    <>
      <ExamList />
      <h2 className="mt-10 text-2xl">Sesi</h2>
      <SessionTable />
    </>
  );
}
