'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { localInput } from '@/components/admin/SessionDialog';
import { StaffPicker } from '@/components/admin/StaffPicker';
import { MonitorBoard } from '@/components/monitor/MonitorBoard';
import { Button, ButtonLink, Dialog, Field, inputClass, Loading } from '@/components/ui';
import { useNow } from '@/hooks/useBrowser';
import { useAction, useSchool } from '@/hooks/useSchool';
import type { BoardRow } from '@/lib/board';
import type { ParticipantAction, Person, SchoolBoard } from '@/lib/school';
import { callSchool } from '@/lib/school-api';

const REFRESH = 3_000;

function RowActions({ board, row, onDone }: { board: SchoolBoard; row: BoardRow; onDone: () => void }) {
  const { busy, error, run } = useAction();
  const [confirming, setConfirming] = useState(false);
  const act = (action: ParticipantAction) => () =>
    void run(async () => {
      await callSchool('peserta-tindak', { sessionId: board.id, attemptId: row.id, ...action });
      onDone();
    });

  const started = row.status !== 'ready';
  const canDelete = !started || board.manager;
  return (
    <>
      {row.moveCode && (
        <div className="w-full rounded-lg bg-rose-wash p-3">
          <p><b>Minta pindah ke gawai lain.</b> Datangi pesertanya dan pastikan kode di gawai barunya <b className="font-display text-xl">{row.moveCode}</b>. Jawaban yang belum terkirim dari gawai lama tidak ikut pindah.</p>
          <Button tone="primary" className="mt-2" disabled={busy} onClick={act({ action: 'pindah', code: row.moveCode })}>Kodenya sama, izinkan</Button>
        </div>
      )}
      {row.late.length > 0 && (
        <div className="w-full rounded-lg bg-rose-wash p-3">
          <p><b>Terkirim terlambat:</b> soal {row.late.join(', ')}. Jawabannya tiba setelah waktu habis, biasanya karena internet putus. Jika ditolak, yang dinilai adalah jawaban sebelum waktu habis.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button tone={row.lateRejected === false ? 'ink' : 'plain'} disabled={busy} onClick={act({ action: 'terlambat', reject: false })}>Terima</Button>
            <Button tone={row.lateRejected === true ? 'ink' : 'plain'} disabled={busy} onClick={act({ action: 'terlambat', reject: true })}>Tolak</Button>
          </div>
        </div>
      )}
      {row.status === 'finished' ? (
        <Button tone="ink" disabled={busy} onClick={act({ action: 'buka', minutes: 5 })}>Buka lagi, minimal 5 menit</Button>
      ) : (
        started && (
          <>
            <Button tone="ink" disabled={busy} onClick={act({ action: 'waktu', minutes: 5 })}>Tambah 5 menit</Button>
            <Button tone="danger" disabled={busy} onClick={act({ action: 'akhiri' })}>Akhiri ujiannya</Button>
          </>
        )
      )}
      {canDelete &&
        (confirming || !started ? (
          <Button tone={started ? 'primary' : 'danger'} disabled={busy} onClick={act({ action: 'hapus' })}>{started ? 'Ya, hapus semua jawabannya' : 'Lepas nomor ini'}</Button>
        ) : (
          <Button tone="danger" onClick={() => setConfirming(true)}>Hapus jawaban dan ulangi</Button>
        ))}
      {error && <p role="alert" className="w-full font-semibold text-rose-deep">{error}</p>}
    </>
  );
}

function SessionSettings({ board, onClose }: { board: SchoolBoard; onClose: () => void }) {
  const router = useRouter();
  const { data: staff } = useSchool<Person[]>('staf-daftar');
  const { busy, error, run } = useAction();
  const [closes, setCloses] = useState(localInput(new Date(board.closesAt)));
  const [supervisors, setSupervisors] = useState(board.supervisors);
  const [confirming, setConfirming] = useState(false);
  return (
    <Dialog title="Atur sesi" onClose={onClose}>
      <div className="space-y-4">
        <Field label="Token berakhir" hint="Hanya mengatur kapan peserta boleh masuk. Yang sudah mulai tetap mendapat waktu penuh.">
          <input type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} className={inputClass} />
        </Field>
        {staff && <StaffPicker label="Pengawas" hint="Mereka bisa membuka papan pantau, tanpa melihat soal dan nilai." people={staff} chosen={supervisors} onChange={setSupervisors} />}
        {error && <p role="alert" className="font-semibold text-rose-deep">{error}</p>}
        <div className="flex flex-wrap justify-between gap-2">
          <Button
            tone={confirming ? 'primary' : 'danger'}
            disabled={busy}
            onClick={() =>
              confirming
                ? void run(async () => {
                    await callSchool('sesi-hapus', { id: board.id });
                    router.push('/sekolah');
                  })
                : setConfirming(true)
            }
          >
            {confirming ? 'Ya, hapus beserta semua nilai' : 'Hapus sesi'}
          </Button>
          <Button
            tone="ink"
            disabled={busy || !staff}
            onClick={() =>
              void run(async () => {
                await callSchool('sesi-atur', { id: board.id, closesAt: new Date(closes).getTime(), supervisors });
                onClose();
              })
            }
          >
            Simpan
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

export function SchoolBoardPage({ sessionId }: { sessionId: string }) {
  const now = useNow();
  const { data: board, error, reload } = useSchool<SchoolBoard>('sesi-papan', sessionId, REFRESH);
  const [settings, setSettings] = useState(false);
  if (!board) {
    return error ? (
      <div className="py-12 text-center">
        <h1 className="text-2xl">{error}</h1>
        <ButtonLink href="/sekolah" className="mt-4">Lihat semua sesi</ButtonLink>
      </div>
    ) : (
      <Loading />
    );
  }
  return (
    <>
      <MonitorBoard
        board={board}
        now={now}
        canSeeScores={board.manager}
        tools={
          board.manager && (
            <>
              <ButtonLink href={`/sekolah/sesi/${sessionId}/analisis`}>Analisis soal</ButtonLink>
              <Button onClick={() => setSettings(true)}>Atur sesi</Button>
            </>
          )
        }
        notice={error && <p role="status" className="mt-5 rounded-xl bg-marker px-4 py-3 font-semibold">{error} Papan ini menampilkan data terakhir.</p>}
        actions={(row, close) => (
          <RowActions
            key={row.id}
            board={board}
            row={row}
            onDone={() => {
              close();
              reload();
            }}
          />
        )}
      />
      {settings && (
        <SessionSettings
          board={board}
          onClose={() => {
            setSettings(false);
            reload();
          }}
        />
      )}
    </>
  );
}
