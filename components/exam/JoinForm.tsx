'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Field, inputClass, Logo } from '@/components/ui';
import { startAttempt } from '@/lib/attempt';
import { createAttempt, findAttempt, getState, isSimulated } from '@/lib/demo/store';
import { allQuestions, totalMinutes } from '@/lib/exam';
import { cleanToken, findSeat } from '@/lib/session';
import type { ExamSession, Participant } from '@/lib/types';

export function JoinForm({ initialNumber, initialToken }: { initialNumber: string; initialToken: string }) {
  const router = useRouter();
  const [number, setNumber] = useState(initialNumber);
  const [token, setToken] = useState(initialToken);
  const [error, setError] = useState('');
  const [seat, setSeat] = useState<{ session: ExamSession; participant: Participant; resuming: boolean } | null>(null);

  function check(event: FormEvent) {
    event.preventDefault();
    const state = getState();
    const result = findSeat(state.sessions, token, number, Date.now());
    if (!result.ok) return setError(result.reason);
    if (isSimulated(result.session, result.participant.number))
      return setError('Nomor ini sedang dipakai peserta simulasi. Di demo ini, pakai nomor 26-025.');
    setError('');
    setSeat({ ...result, resuming: Boolean(findAttempt(state, result.session.id, result.participant.number)) });
  }

  function begin() {
    if (!seat) return;
    const { session, participant, resuming } = seat;
    if (!resuming) createAttempt(startAttempt(session, participant, Date.now(), Math.floor(Math.random() * 2 ** 31)));
    router.push(`/peserta/${session.id}/${encodeURIComponent(participant.number)}`);
  }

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
                ...(seat.session.roster.length > 0 ? [['Nomor peserta', seat.participant.number]] : []),
                ['Ujian', seat.session.exam.title],
                ['Sesi', seat.session.name],
                ['Jumlah soal', String(allQuestions(seat.session.exam).length)],
                ['Status', seat.resuming ? 'Lanjutan' : 'Tes baru'],
                ['Alokasi waktu', `${totalMinutes(seat.session.exam)} menit`],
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
              <Button tone="primary" onClick={begin}>{seat.resuming ? 'Lanjutkan ujian' : 'Mulai mengerjakan'}</Button>
              <Button onClick={() => setSeat(null)}>Data ini salah</Button>
            </div>
          </section>
        ) : (
          <form onSubmit={check} className="min-w-0 flex-1 space-y-4 p-5 sm:p-6">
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
            {error && <p role="alert" className="font-semibold text-rose-deep">{error}</p>}
            <Button type="submit" tone="primary" className="w-full">Periksa data</Button>
            <div className="border-t border-line pt-4 text-sm text-soft">
              <p>Mau coba? Pilih salah satu ujian demo:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  ['TKA', '26-025', 'MELATI'],
                  ['SNBT', '26-025', 'KUNCUP'],
                  ['Kuis singkat', 'Peserta Demo', 'CENDOL'],
                ].map(([label, demoNumber, demoToken]) => (
                  <Button
                    key={label}
                    className="px-3 text-sm"
                    onClick={() => {
                      setNumber(demoNumber);
                      setToken(demoToken);
                      setError('');
                    }}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
