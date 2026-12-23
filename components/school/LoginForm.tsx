'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Field, inputClass, Logo } from '@/components/ui';
import { useAction } from '@/hooks/useSchool';
import { MIN_PASSWORD } from '@/lib/school';
import { callSchool } from '@/lib/school-api';

export function LoginForm({ firstRun, schoolName }: { firstRun: boolean; schoolName: string }) {
  const [form, setForm] = useState({ code: '', name: '', username: '', password: '' });
  const router = useRouter();
  const { busy, error, run } = useAction();

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await callSchool(firstRun ? 'siapkan' : 'masuk', form);
      router.replace('/sekolah');
      router.refresh();
    });
  }
  const bind = (key: keyof typeof form) => ({
    required: true,
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
    className: inputClass,
  });

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-8">
      <Logo />
      <form onSubmit={submit} className="mt-5 space-y-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <div>
          <h1 className="text-2xl">{firstRun ? 'Buat akun admin sekolah' : 'Masuk guru dan pengawas'}</h1>
          <p className="mt-1 text-soft">
            {firstRun ? 'Ini akun pertama. Akun guru dan pengawas dibuat dari dalam.' : schoolName || 'Akunnya dibuat oleh admin sekolah.'}
          </p>
        </div>
        {firstRun && (
          <>
            <Field label="Kode pemasangan" hint="Ditampilkan di akhir proses pemasangan."><input {...bind('code')} autoComplete="off" /></Field>
            <Field label="Nama lengkap"><input {...bind('name')} autoComplete="name" /></Field>
          </>
        )}
        <Field label="Username"><input {...bind('username')} autoComplete="username" autoCapitalize="none" spellCheck={false} /></Field>
        <Field label="Kata sandi" hint={firstRun && `Minimal ${MIN_PASSWORD} karakter.`}>
          <input {...bind('password')} type="password" autoComplete={firstRun ? 'new-password' : 'current-password'} />
        </Field>
        {error && <p role="alert" className="font-semibold text-rose-deep">{error}</p>}
        <Button type="submit" tone="primary" disabled={busy} className="w-full">{firstRun ? 'Buat akun' : 'Masuk'}</Button>
        {!firstRun && <p className="text-sm text-soft">Lupa kata sandi? Minta admin sekolah membuatkan yang baru.</p>}
      </form>
      <Link href="/ujian" className="mt-3 inline-flex min-h-11 items-center self-center font-semibold underline decoration-rose-line decoration-2 underline-offset-4">Aku peserta ujian</Link>
    </main>
  );
}
