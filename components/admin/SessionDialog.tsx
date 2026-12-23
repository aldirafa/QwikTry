'use client';

import { useState, type FormEvent } from 'react';
import { Button, ButtonLink, Dialog, Field, inputClass } from '@/components/ui';
import { saveSession } from '@/lib/demo/store';
import { newId } from '@/lib/exam';
import { createToken, parseRoster } from '@/lib/session';
import type { Exam, ExamSession } from '@/lib/types';

/** Format waktu lokal yang diminta <input type="datetime-local">. */
function localInput(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function defaultWindow() {
  const start = new Date();
  return { opens: localInput(start), closes: localInput(new Date(start.getTime() + 2 * 3_600_000)) };
}

export function SessionDialog({ exam, onClose }: { exam: Exam; onClose: () => void }) {
  const [initial] = useState(defaultWindow);
  const [name, setName] = useState('');
  const [opens, setOpens] = useState(initial.opens);
  const [closes, setCloses] = useState(initial.closes);
  const [rosterText, setRosterText] = useState('');
  const [error, setError] = useState('');
  const [created, setCreated] = useState<ExamSession | null>(null);
  const [copied, setCopied] = useState(false);
  const { roster, duplicates } = parseRoster(rosterText);

  function submit(event: FormEvent) {
    event.preventDefault();
    const opensAt = new Date(opens).getTime();
    const closesAt = new Date(closes).getTime();
    if (!(closesAt > opensAt)) return setError('Waktu tutup harus setelah waktu buka.');
    if (rosterText.trim() && roster.length === 0) return setError('Daftar peserta belum terbaca. Tulis "nomor, nama" di setiap baris.');
    if (duplicates.length > 0) return setError(`Nomor peserta ganda: ${duplicates.join(', ')}.`);
    const session: ExamSession = { id: newId(), exam, name: name.trim() || exam.title, token: createToken(), opensAt, closesAt, roster };
    try {
      saveSession(session);
      setCreated(session);
    } catch (cause) {
      setError((cause as Error).message);
    }
  }

  if (created) {
    const link = `${window.location.origin}/peserta?token=${created.token}`;
    return (
      <Dialog title="Sesi siap" onClose={onClose}>
        <p>Bagikan token ini ke peserta. Mereka memasukkannya bersama {created.roster.length > 0 ? 'nomor peserta' : 'nama'}.</p>
        <p className="my-5 rounded-xl border border-rose-line bg-rose-wash py-4 text-center font-display text-5xl font-extrabold tracking-[0.15em]">{created.token}</p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))}>{copied ? 'Tautan disalin' : 'Salin tautan masuk'}</Button>
          <ButtonLink href={`/pengawas/${created.id}`} tone="primary">Pantau sesi</ButtonLink>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog title={`Buka sesi: ${exam.title}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nama sesi">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Misalnya: XII IPA 2, jam ke-3" className={inputClass} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Token mulai berlaku">
            <input type="datetime-local" required value={opens} onChange={(e) => setOpens(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Token berakhir">
            <input type="datetime-local" required value={closes} onChange={(e) => setCloses(e.target.value)} className={inputClass} />
          </Field>
        </div>
        <Field
          label="Daftar peserta"
          hint={roster.length > 0 ? `${roster.length} peserta terbaca.` : 'Opsional. Kosongkan untuk latihan bebas: siapa pun yang punya token bisa masuk dengan namanya.'}
        >
          <textarea
            rows={5}
            value={rosterText}
            onChange={(e) => setRosterText(e.target.value)}
            placeholder={'001, Ani Lestari\n002, Budi Santoso'}
            className={inputClass}
          />
        </Field>
        {error && <p role="alert" className="font-semibold text-rose-deep">{error}</p>}
        <Button type="submit" tone="primary" className="w-full">Buat token</Button>
      </form>
    </Dialog>
  );
}
