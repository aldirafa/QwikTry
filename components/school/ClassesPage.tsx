'use client';

import { useState } from 'react';
import { Button, Dialog, Field, inputClass, Loading } from '@/components/ui';
import { useAction, useSchool } from '@/hooks/useSchool';
import type { SchoolClass } from '@/lib/school';
import { callSchool } from '@/lib/school-api';
import { parseRoster } from '@/lib/session';

function ClassDialog({ initial, onClose }: { initial: SchoolClass | null; onClose: () => void }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [text, setText] = useState(initial?.roster.map((p) => `${p.number}, ${p.name}`).join('\n') ?? '');
  const [confirming, setConfirming] = useState(false);
  const { busy, error, run } = useAction();
  const { roster, duplicates } = parseRoster(text);
  const act = (work: () => Promise<void>) => () =>
    void run(async () => {
      await work();
      onClose();
    });
  return (
    <Dialog title={initial ? 'Ubah kelas' : 'Tambah kelas'} onClose={onClose}>
      <div className="space-y-4">
        <Field label="Nama kelas"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Misalnya: XII IPS 1" className={inputClass} /></Field>
        <Field label="Daftar siswa" hint={roster.length > 0 ? `${roster.length} siswa terbaca.` : 'Salin dua kolom dari Excel, nomor lalu nama, dan tempel di sini.'}>
          <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={'001, Ani Lestari\n002, Budi Santoso'} className={inputClass} />
        </Field>
        {(error || duplicates.length > 0) && <p role="alert" className="font-semibold text-rose-deep">{error || `Nomor ganda: ${duplicates.join(', ')}.`}</p>}
        <div className="flex flex-wrap justify-between gap-2">
          {initial ? (
            <Button tone={confirming ? 'primary' : 'danger'} disabled={busy} onClick={confirming ? act(() => callSchool('kelas-hapus', { id: initial.id })) : () => setConfirming(true)}>
              {confirming ? 'Ya, hapus kelas ini' : 'Hapus kelas'}
            </Button>
          ) : (
            <span />
          )}
          <Button tone="ink" disabled={busy || duplicates.length > 0} onClick={act(() => callSchool('kelas-simpan', { id: initial?.id, name, roster }))}>Simpan kelas</Button>
        </div>
      </div>
    </Dialog>
  );
}

export function ClassesPage() {
  const { data, error, reload } = useSchool<SchoolClass[]>('kelas-daftar');
  const [editing, setEditing] = useState<SchoolClass | 'new' | null>(null);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Kelas</h1>
        <Button tone="primary" onClick={() => setEditing('new')}>Tambah kelas</Button>
      </div>
      <p className="mt-1 max-w-2xl text-soft">Simpan daftar siswa sekali, lalu pilih kelasnya setiap membuka sesi. Daftar ini dipakai bersama semua guru. Mengubahnya tidak mengubah sesi yang sudah dibuat.</p>
      {error && <p role="alert" className="mt-3 font-semibold text-rose-deep">{error}</p>}
      {!data && !error && <Loading />}
      {data && (
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">
          {data.map((item) => (
            <li key={item.id} className="flex items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg">{item.name}</h2>
                <p className="text-soft">{item.roster.length} siswa</p>
              </div>
              <Button onClick={() => setEditing(item)} aria-label={`Ubah ${item.name}`}>Ubah</Button>
            </li>
          ))}
          {data.length === 0 && <li className="p-8 text-center text-soft">Belum ada kelas. Tambahkan yang pertama dengan menempel daftar dari Excel.</li>}
        </ul>
      )}
      {editing && (
        <ClassDialog
          initial={editing === 'new' ? null : editing}
          onClose={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </>
  );
}
