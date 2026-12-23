'use client';

import { useState, type FormEvent } from 'react';
import { Button, ButtonLink, Dialog, Field, inputClass } from '@/components/ui';
import type { Person, SchoolClass } from '@/lib/school';
import { parseRoster } from '@/lib/session';
import type { Participant } from '@/lib/types';
import { StaffPicker } from './StaffPicker';

/** Format waktu lokal yang diminta <input type="datetime-local">. */
export function localInput(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function defaultWindow() {
  const start = new Date();
  return { opens: localInput(start), closes: localInput(new Date(start.getTime() + 2 * 3_600_000)) };
}

export interface SessionDraft {
  name: string;
  opensAt: number;
  closesAt: number;
  roster: Participant[];
  classId?: string;
  supervisors: string[];
}

export interface OpenedSession {
  token: string;
  /** Alamat halaman masuk peserta, tanpa token. */
  joinPath: string;
  boardHref: string;
}

interface DialogProps {
  title: string;
  create: (draft: SessionDraft) => Promise<OpenedSession>;
  onClose: () => void;
  /** Hanya di versi sekolah. */
  classes?: SchoolClass[];
  staff?: Person[];
}

export function SessionDialog({ title, create, onClose, classes = [], staff = [] }: DialogProps) {
  const [initial] = useState(defaultWindow);
  const [name, setName] = useState('');
  const [opens, setOpens] = useState(initial.opens);
  const [closes, setCloses] = useState(initial.closes);
  const [rosterText, setRosterText] = useState('');
  const [error, setError] = useState('');
  const [classId, setClassId] = useState('');
  const [supervisors, setSupervisors] = useState<string[]>([]);
  const [created, setCreated] = useState<OpenedSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const chosen = classes.find((c) => c.id === classId);
  const pasted = parseRoster(rosterText);
  const roster = chosen?.roster ?? pasted.roster;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const opensAt = new Date(opens).getTime();
    const closesAt = new Date(closes).getTime();
    if (!(closesAt > opensAt)) return setError('Waktu tutup harus setelah waktu buka.');
    if (!chosen && rosterText.trim() && roster.length === 0) return setError('Daftar peserta belum terbaca. Tulis "nomor, nama" di setiap baris.');
    if (!chosen && pasted.duplicates.length > 0) return setError(`Nomor peserta ganda: ${pasted.duplicates.join(', ')}.`);
    setBusy(true);
    try {
      setCreated(await create({ name: name.trim(), opensAt, closesAt, roster, classId: chosen?.id, supervisors }));
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    const link = `${window.location.origin}${created.joinPath}?token=${created.token}`;
    return (
      <Dialog title="Sesi siap" onClose={onClose}>
        <p>Bagikan token ini ke peserta. Mereka memasukkannya bersama {roster.length > 0 ? 'nomor peserta' : 'nama'}.</p>
        <p className="my-5 rounded-xl border border-rose-line bg-rose-wash py-4 text-center font-display text-5xl font-extrabold tracking-[0.15em]">{created.token}</p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))}>{copied ? 'Tautan disalin' : 'Salin tautan masuk'}</Button>
          <ButtonLink href={created.boardHref} tone="primary">Pantau sesi</ButtonLink>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog title={`Buka sesi: ${title}`} onClose={onClose}>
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
        {classes.length > 0 && (
          <Field label="Kelas" hint={chosen && `${chosen.roster.length} siswa bisa masuk.`}>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className={inputClass}>
              <option value="">Tanpa kelas</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        )}
        {!chosen && <Field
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
        </Field>}
        {staff.length > 0 && (
          <StaffPicker label="Pengawas" hint="Mereka bisa membuka papan pantau, tanpa melihat soal dan nilai." people={staff} chosen={supervisors} onChange={setSupervisors} />
        )}
        {error && <p role="alert" className="font-semibold text-rose-deep">{error}</p>}
        <Button type="submit" tone="primary" disabled={busy} className="w-full">Buat token</Button>
      </form>
    </Dialog>
  );
}
