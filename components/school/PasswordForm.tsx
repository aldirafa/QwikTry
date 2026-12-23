'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Field, inputClass } from '@/components/ui';
import { useAction } from '@/hooks/useSchool';
import { MIN_PASSWORD } from '@/lib/school';
import { callSchool } from '@/lib/school-api';

export function PasswordForm({ first = false }: { first?: boolean }) {
  const [old, setOld] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();
  const { busy, error, run } = useAction();

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await callSchool('ganti-sandi', { old, password });
      router.replace('/sekolah');
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-md space-y-4 py-6">
      <h1 className="text-3xl">{first ? 'Buat kata sandimu sendiri' : 'Ganti kata sandi'}</h1>
      <p className="text-soft">
        {first ? 'Kata sandi dari admin hanya untuk masuk pertama kali.' : 'Setelah diganti, akunmu keluar dari semua perangkat lain.'}
      </p>
      <Field label={first ? 'Kata sandi dari admin' : 'Kata sandi sekarang'}>
        <input type="password" required autoComplete="current-password" value={old} onChange={(e) => setOld(e.target.value)} className={inputClass} />
      </Field>
      <Field label="Kata sandi baru" hint={`Minimal ${MIN_PASSWORD} karakter.`}>
        <input type="password" required minLength={MIN_PASSWORD} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
      </Field>
      {error && <p role="alert" className="font-semibold text-rose-deep">{error}</p>}
      <Button type="submit" tone="primary" disabled={busy} className="w-full">Simpan kata sandi</Button>
    </form>
  );
}
