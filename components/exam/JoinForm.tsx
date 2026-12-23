'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { Button, Field, inputClass, Logo } from '@/components/ui';
import type { Seat } from '@/lib/exam-client';
import { cleanToken } from '@/lib/session';

interface JoinProps {
  initialNumber?: string;
  initialToken?: string;
  /** Lempar Error berisi alasan yang bisa dibaca peserta jika datanya tidak cocok. */
  check: (token: string, number: string) => Promise<Seat>;
  begin: (token: string, number: string) => Promise<void>;
  /** Isi tambahan di bawah formulir. Diberi fungsi untuk mengisi formulirnya. */
  extra?: (fill: (number: string, token: string) => void) => ReactNode;
}

export function JoinForm({ initialNumber = '', initialToken = '', check, begin, extra }: JoinProps) {
  const [number, setNumber] = useState(initialNumber);
  const [token, setToken] = useState(initialToken);
  const [error, setError] = useState('');
  const [seat, setSeat] = useState<Seat | null>(null);
  const [busy, setBusy] = useState(false);

  async function attempt(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void attempt(async () => setSeat(await check(token, number.trim())));
  }

  const alert = error && <p role="alert" className="font-semibold text-rose-deep">{error}</p>;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-8">
      <Logo />
      <div className="mt-5 flex overflow-hidden rounded-2xl border border-rose-line bg-white">
        <div className="timing-marks w-3 shrink-0" aria-hidden="true" />
        {seat ? (
          <section className="min-w-0 flex-1 animate-next p-5 sm:p-6">
            <h1 className="text-2xl">Periksa datamu</h1>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              {[
                ['Nama', seat.participant.name],
                ...(seat.hasRoster ? [['Nomor peserta', seat.participant.number]] : []),
                ['Ujian', seat.examTitle],
                ['Sesi', seat.sessionName],
                ['Jumlah soal', String(seat.questionCount)],
                ['Status', seat.resuming ? 'Lanjutan' : 'Tes baru'],
                ['Alokasi waktu', `${seat.minutes} menit`],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-[7.5rem_1fr] gap-3 py-2">
                  <dt className="text-soft">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-soft">
              {seat.resuming
                ? 'Kamu sudah pernah masuk. Jawabanmu masih ada dan waktunya terus berjalan.'
                : 'Waktu mulai berjalan setelah kamu menekan tombol di bawah. Pengawas bisa melihat jika kamu keluar dari halaman ujian.'}
            </p>
            <div className="mt-5 grid gap-2">
              {alert}
              <Button tone="primary" disabled={busy} onClick={() => void attempt(() => begin(token, number.trim()))}>
                {busy ? 'Menyiapkan soal…' : seat.resuming ? 'Lanjutkan ujian' : 'Mulai mengerjakan'}
              </Button>
              <Button disabled={busy} onClick={() => setSeat(null)}>Data ini salah</Button>
            </div>
          </section>
        ) : (
          <form onSubmit={submit} className="min-w-0 flex-1 space-y-4 p-5 sm:p-6">
            <h1 className="text-2xl">Masuk ujian</h1>
            <Field label="Nomor peserta" hint="Untuk latihan tanpa daftar peserta, isi namamu.">
              <input value={number} onChange={(e) => setNumber(e.target.value)} autoComplete="off" className={inputClass} />
            </Field>
            <Field label="Token" hint="Enam karakter dari pengawas.">
              <input
                value={token}
                onChange={(e) => setToken(cleanToken(e.target.value))}
                maxLength={6}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                className={`${inputClass} font-display text-2xl font-bold tracking-[0.3em]`}
              />
            </Field>
            {alert}
            <Button type="submit" tone="primary" disabled={busy} className="w-full">{busy ? 'Memeriksa…' : 'Periksa data'}</Button>
            {extra?.((nextNumber, nextToken) => {
              setNumber(nextNumber);
              setToken(nextToken);
              setError('');
            })}
          </form>
        )}
      </div>
    </main>
  );
}
