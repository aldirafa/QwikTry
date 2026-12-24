'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Dialog, Field, inputClass, Loading } from '@/components/ui';
import { useAction, useSchool } from '@/hooks/useSchool';
import { RETENTION_CHOICES, ROLE_LABELS, type Account, type NewPassword, type Role, type Settings } from '@/lib/school';
import { callSchool } from '@/lib/school-api';
import { useUser } from './SchoolShell';

const ROLE_HINTS: Record<Role, string> = {
  admin: 'Melihat semua ujian dan sesi, serta mengatur akun.',
  guru: 'Menyusun ujian, membuka sesi, dan melihat nilai sesinya sendiri.',
  pengawas: 'Hanya membuka papan pantau sesi yang ditugaskan.',
};

function AccountDialog({ account, onClose, onPassword }: { account: Account | null; onClose: () => void; onPassword: (value: NewPassword) => void }) {
  const [form, setForm] = useState({ name: account?.name ?? '', username: account?.username ?? '', role: account?.role ?? ('guru' as Role), active: account?.active ?? true });
  const { busy, error, run } = useAction();
  const save = () =>
    run(async () => {
      if (account) {
        await callSchool('akun-ubah', { id: account.id, ...form });
        onClose();
      } else onPassword(await callSchool<NewPassword>('akun-buat', form));
    });
  return (
    <Dialog title={account ? `Ubah akun ${account.name}` : 'Tambah akun'} onClose={onClose}>
      <div className="space-y-4">
        <Field label="Nama lengkap"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} /></Field>
        <Field label="Username" hint={account ? 'Username tidak bisa diubah.' : 'Huruf kecil, angka, titik, atau strip. Misalnya: siti.aminah'}>
          <input value={form.username} disabled={account !== null} autoCapitalize="none" spellCheck={false} onChange={(e) => setForm({ ...form, username: e.target.value })} className={`${inputClass} disabled:opacity-60`} />
        </Field>
        <Field label="Peran" hint={ROLE_HINTS[form.role]}>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })} className={inputClass}>
            {Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        {account && (
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="mt-1 size-5 accent-ink" />
            <span><b className="block">Akun aktif</b><span className="text-sm text-soft">Jika dimatikan, akunnya tidak bisa masuk. Ujian buatannya tetap ada.</span></span>
          </label>
        )}
        {error && <p role="alert" className="font-semibold text-rose-deep">{error}</p>}
        <div className="flex flex-wrap justify-between gap-2">
          {account ? (
            <Button disabled={busy} onClick={() => void run(async () => onPassword(await callSchool<NewPassword>('akun-reset', { id: account.id })))}>Buat kata sandi baru</Button>
          ) : (
            <span />
          )}
          <Button tone="ink" disabled={busy} onClick={() => void save()}>{account ? 'Simpan' : 'Buat akun'}</Button>
        </div>
      </div>
    </Dialog>
  );
}

function PasswordDialog({ value, onClose }: { value: NewPassword; onClose: () => void }) {
  return (
    <Dialog title="Berikan ini ke orangnya" onClose={onClose}>
      <dl className="grid grid-cols-[7rem_1fr] gap-y-2 rounded-xl border border-rose-line bg-rose-wash p-4">
        <dt>Username</dt><dd className="font-bold">{value.username}</dd>
        <dt>Kata sandi</dt><dd className="font-display text-xl font-extrabold">{value.password}</dd>
      </dl>
      <p className="mt-3 text-soft">Kata sandi ini hanya tampil sekali, dan harus diganti saat pertama masuk.</p>
      <Button tone="ink" className="mt-4 w-full" onClick={onClose}>Sudah kucatat</Button>
    </Dialog>
  );
}

function SettingsForm({ initial }: { initial: Settings }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  const change = (patch: Partial<Settings>) => {
    setForm({ ...form, ...patch });
    setSaved(false);
  };
  return (
    <div className="mt-4 space-y-4 rounded-xl border border-line bg-white p-4 sm:p-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nama sekolah"><input value={form.schoolName} onChange={(e) => change({ schoolName: e.target.value })} className={inputClass} /></Field>
        <Field label="Simpan data siswa selama" hint="Dihitung sejak token berakhir. Setelah itu sesi, jawaban, nilai, dan kelas yang tidak lagi dipakai terhapus otomatis.">
          <select value={form.retentionMonths} onChange={(e) => change({ retentionMonths: Number(e.target.value) })} className={inputClass}>
            {RETENTION_CHOICES.map((months) => <option key={months} value={months}>{months} bulan</option>)}
          </select>
        </Field>
      </div>
      {form.retentionMonths < initial.retentionMonths && <p className="font-semibold text-rose-deep">Data yang lebih lama dari {form.retentionMonths} bulan akan terhapus dalam satu jam setelah disimpan. Unduh nilainya dulu.</p>}
      <label className="flex items-start gap-3">
        <input type="checkbox" checked={form.aiAllowed} onChange={(e) => change({ aiAllowed: e.target.checked })} className="mt-1 size-5 shrink-0 accent-ink" />
        <span>
          <span className="block font-semibold">Izinkan guru memakai AI untuk menyusun soal</span>
          <span className="block text-sm text-soft">QwikTry hanya menyiapkan perintahnya. Guru memakai akun AI miliknya sendiri, dan diingatkan untuk tidak memasukkan data siswa.</span>
        </span>
      </label>
      {error && <p role="alert" className="font-semibold text-rose-deep">{error}</p>}
      <Button
        tone="ink"
        disabled={busy}
        onClick={() =>
          void run(async () => {
            await callSchool('atur-simpan', form);
            setSaved(true);
            router.refresh();
          })
        }
      >
        {saved ? 'Tersimpan' : 'Simpan pengaturan'}
      </Button>
    </div>
  );
}

export function AccountsPage() {
  const me = useUser();
  const { data: accounts, error, reload } = useSchool<Account[]>('akun-daftar');
  const { data: settings } = useSchool<Settings>('atur-ambil');
  const [editing, setEditing] = useState<Account | 'new' | null>(null);
  const [password, setPassword] = useState<NewPassword | null>(null);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Akun guru dan pengawas</h1>
        <Button tone="primary" onClick={() => setEditing('new')}>Tambah akun</Button>
      </div>
      {error && <p role="alert" className="mt-3 font-semibold text-rose-deep">{error}</p>}
      {!accounts && !error && <Loading />}
      {accounts && (
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">
          {accounts.map((account) => (
            <li key={account.id} className={`flex items-center gap-4 p-4 ${account.active ? '' : 'text-soft'}`}>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg">{account.name}</h2>
                <p className="text-soft">{account.username}, {ROLE_LABELS[account.role]}{!account.active && ', tidak aktif'}</p>
              </div>
              {account.id === me.id ? <span className="text-soft">Akunmu</span> : <Button onClick={() => setEditing(account)} aria-label={`Ubah ${account.name}`}>Ubah</Button>}
            </li>
          ))}
        </ul>
      )}
      <h2 className="mt-10 text-2xl">Sekolah dan data siswa</h2>
      {settings && <SettingsForm initial={settings} />}

      {editing && (
        <AccountDialog
          account={editing === 'new' ? null : editing}
          onClose={() => {
            setEditing(null);
            reload();
          }}
          onPassword={(value) => {
            setEditing(null);
            setPassword(value);
            reload();
          }}
        />
      )}
      {password && <PasswordDialog value={password} onClose={() => setPassword(null)} />}
    </>
  );
}
