'use client';

import { useMemo, useState } from 'react';
import { Button, Dialog, Field, inputClass } from '@/components/ui';
import { buildPrompt, LEVELS, MAX_DRAFTS, readReply, type DraftRequest } from '@/lib/ai-draft';
import type { Picked } from '@/lib/bank';
import { QUESTION_TYPES } from '@/lib/exam';
import type { QuestionType } from '@/lib/types';
import { QuestionList } from './QuestionList';

const PRIVACY_URL = 'https://github.com/aldirafa/QwikTry/blob/main/docs/wiki/Privasi-dan-AI.md';
const TASKS = { new: 'Buat soal baru', copy: 'Salin soal dari foto atau dokumen' } as const;

const START: DraftRequest = { task: 'new', material: '', count: 5, types: ['single'], level: 'Campuran', passage: false };

export function AiDialog({ allowed, onAdd, onClose }: { allowed: boolean; onAdd: (picked: Picked) => void; onClose: () => void }) {
  const [request, setRequest] = useState(START);
  const [agreed, setAgreed] = useState(false);
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null);
  const [reply, setReply] = useState('');
  const { questions, passages, warnings } = useMemo(() => readReply(reply), [reply]);

  const change = (patch: Partial<DraftRequest>) => {
    setRequest({ ...request, ...patch });
    setCopied(null);
  };
  const toggle = (type: QuestionType) =>
    change({ types: request.types.includes(type) ? request.types.filter((t) => t !== type) : [...request.types, type] });
  const isNew = request.task === 'new';
  const validCount = Number.isInteger(request.count) && request.count >= 1 && request.count <= MAX_DRAFTS;
  const ready = agreed && request.types.length > 0 && (!isNew || (request.material.trim() !== '' && validCount));
  const prompt = buildPrompt(request);

  if (!allowed) {
    return (
      <Dialog title="Bantuan AI" onClose={onClose}>
        <p>Sekolahmu belum mengizinkan pemakaian AI. Admin sekolah bisa menyalakannya di <b>Akun dan data</b>.</p>
      </Dialog>
    );
  }
  return (
    <Dialog title="Bantuan AI" onClose={onClose}>
      <p className="text-soft">QwikTry menyiapkan perintahnya. Kamu menempelkannya ke AI yang biasa kamu pakai, lalu membawa jawabannya kembali ke sini.</p>

      <h3 className="mt-5 text-xl">1. Siapkan perintah</h3>
      <div className="mt-3 space-y-4">
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">Tugas</legend>
          {(Object.keys(TASKS) as (keyof typeof TASKS)[]).map((task) => (
            <label key={task} className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 font-semibold ${request.task === task ? 'border-ink bg-canvas' : 'border-line'}`}>
              <input type="radio" name="tugas" checked={request.task === task} onChange={() => change({ task })} className="size-5 shrink-0 accent-ink" />
              {TASKS[task]}
            </label>
          ))}
        </fieldset>
        <Field
          label={isNew ? 'Topik atau materi' : 'Permintaan tambahan'}
          hint={isNew ? 'Tulis topiknya, atau tempel materinya. Dokumen juga bisa dilampirkan langsung di AI.' : 'Opsional, misalnya "hanya nomor 1 sampai 10".'}
        >
          <textarea rows={isNew ? 4 : 2} value={request.material} onChange={(e) => change({ material: e.target.value })} className={inputClass} />
        </Field>
        {isNew && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Jumlah soal">
                <input type="number" min={1} max={MAX_DRAFTS} value={request.count || ''} onChange={(e) => change({ count: Number(e.target.value) })} className={inputClass} />
              </Field>
              <Field label="Kesulitan">
                <select value={request.level} onChange={(e) => change({ level: e.target.value as DraftRequest['level'] })} className={inputClass}>
                  {LEVELS.map((level) => <option key={level}>{level}</option>)}
                </select>
              </Field>
            </div>
            <label className="flex items-center gap-3">
              <input type="checkbox" checked={request.passage} onChange={(e) => change({ passage: e.target.checked })} className="size-5 shrink-0 accent-ink" />
              Buatkan juga teks bacaannya
            </label>
          </>
        )}
        <fieldset>
          <legend className="font-semibold">Tipe soal{isNew ? '' : ' yang ada di dokumen'}</legend>
          <div className="mt-1 grid gap-x-4 sm:grid-cols-2">
            {(Object.keys(QUESTION_TYPES) as QuestionType[]).map((type) => (
              <label key={type} className="flex min-h-10 items-center gap-3">
                <input type="checkbox" checked={request.types.includes(type)} onChange={() => toggle(type)} className="size-5 shrink-0 accent-ink" />
                {QUESTION_TYPES[type].label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="rounded-lg bg-rose-wash p-4 text-sm">
          <p className="font-semibold">Sebelum memakai AI</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>Jangan memasukkan nama, nomor, foto, nilai, atau jawaban siswa. Data anak dilindungi UU PDP, dan pemrosesannya butuh persetujuan orang tua atau wali.</li>
            <li>Isi yang kamu kirim bisa disimpan di luar negeri dan dipakai untuk mengembangkan AI-nya, terutama di akun gratis. Jangan kirim soal ujian yang masih rahasia.</li>
            <li>Pakai materi yang memang boleh kamu bagikan, dan ikuti aturan sekolahmu.</li>
          </ul>
          <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold underline underline-offset-4">Baca panduan privasi</a>
          <label className="mt-3 flex items-start gap-3 font-semibold">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-ink" />
            Bahanku tidak memuat data siswa dan boleh dikirim ke layanan AI
          </label>
        </div>
        <Button
          tone={copied === 'yes' ? 'plain' : 'primary'}
          className="w-full"
          disabled={!ready}
          onClick={() => navigator.clipboard.writeText(prompt).then(() => setCopied('yes'), () => setCopied('failed'))}
        >
          {copied === 'yes' ? 'Perintah tersalin' : 'Salin perintah'}
        </Button>
        {ready && (
          <details open={copied === 'failed' || undefined}>
            <summary className="text-sm font-semibold">{copied === 'failed' ? 'Browser menolak menyalin. Salin sendiri dari sini' : 'Lihat perintahnya'}</summary>
            <textarea readOnly rows={8} value={prompt} aria-label="Isi perintah" onFocus={(e) => e.target.select()} className={`${inputClass} mt-2 text-sm`} />
          </details>
        )}
      </div>

      <h3 className="mt-6 text-xl">2. Tempel jawabannya</h3>
      <p className="mt-1 text-soft">
        Buka ChatGPT, Gemini, Claude, atau AI lain, lalu tempel perintahnya.{!isNew && ' Lampirkan foto atau dokumennya juga.'} Salin seluruh jawabannya ke sini.
      </p>
      <textarea rows={6} aria-label="Jawaban AI" value={reply} onChange={(e) => setReply(e.target.value)} className={`${inputClass} mt-2 text-sm`} />
      {reply.trim() && questions.length === 0 && (
        <p role="alert" className="mt-2 font-semibold text-rose-deep">Belum ada soal yang dikenali. Minta AI menulis ulang sesuai contoh bentuknya, lalu tempel lagi.</p>
      )}
      <QuestionList questions={questions} warnings={warnings} />
      <Button tone="primary" className="mt-5 w-full" disabled={questions.length === 0} onClick={() => onAdd({ questions, passages })}>
        {questions.length > 0 ? `Tambahkan ${questions.length} draf` : 'Tambahkan draf'}
      </Button>
      <p className="mt-2 text-sm text-soft">Setiap draf perlu kamu setujui sebelum sesi bisa dibuka.</p>
    </Dialog>
  );
}
