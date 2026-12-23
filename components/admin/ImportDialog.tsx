'use client';

import { useMemo, useState } from 'react';
import { Markdown } from '@/components/Markdown';
import { Button, Dialog, Field, inputClass } from '@/components/ui';
import { LETTERS, QUESTION_TYPES } from '@/lib/exam';
import { stackImages } from '@/lib/image';
import { parsePastedQuestions } from '@/lib/question-import';
import type { Passage, Question } from '@/lib/types';

const SAMPLE = `1. Ibu kota Provinsi Jawa Barat adalah …
A. Bandung
B. Bogor
C. Bekasi
Kunci: A

2. Manakah yang termasuk bilangan prima?
A. 2
B. 3
C. 4
Kunci: A, B

3. Tentukan benar atau salah.
- Matahari adalah bintang. (Benar)
- Bulan adalah planet. (Salah)

4. Hasil dari $2^5$ adalah …
Kunci: 32`;

interface Result {
  questions: Question[];
  passages: Passage[];
  warnings: string[];
}

async function readFile(file: File): Promise<Result> {
  // Pembaca Word baru dimuat saat dipakai.
  const { importWord } = await import('@/lib/word');
  const { questions, passages, warnings, pictures } = importWord(new Uint8Array(await file.arrayBuffer()));
  const withImage = async <T extends Question | Passage>(item: T, name: string): Promise<T> => {
    const found = pictures.get(item.id);
    if (!found) return item;
    try {
      return { ...item, image: await stackImages(found) };
    } catch {
      warnings.push(`${name}: gambarnya tidak bisa dibaca. Tambahkan lagi sebagai JPG atau PNG.`);
      return item;
    }
  };
  return {
    questions: await Promise.all(questions.map((q, i) => withImage(q, `Soal ${i + 1}`))),
    passages: await Promise.all(passages.map((p) => withImage(p, p.title))),
    warnings,
  };
}

function keyOf(question: Question): string {
  switch (question.type) {
    case 'single':
    case 'multi': {
      const ids = question.type === 'single' ? [question.correctId] : question.correctIds;
      return question.options.flatMap((o, i) => (ids.includes(o.id) ? [LETTERS[i]] : [])).join(', ');
    }
    case 'judgment':
      return question.statements.map((s) => question.labels[s.answer ? 0 : 1]).join(', ');
    case 'short':
      return question.accepted.join(' atau ');
  }
}

export function ImportDialog({ onAdd, onClose }: { onAdd: (questions: Question[], passages: Passage[]) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState<(Result & { name: string }) | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const pasted = useMemo(() => parsePastedQuestions(text), [text]);
  const { questions, passages, warnings }: Result = file ?? pasted;

  async function choose(chosen: File | undefined) {
    if (!chosen) return;
    setReading(true);
    setError('');
    setFile(null);
    try {
      const result = await readFile(chosen);
      if (result.questions.length === 0) throw new Error('Tidak ada soal yang dikenali. Pastikan setiap soal bernomor, misalnya "1." atau "1)".');
      setFile({ ...result, name: chosen.name });
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setReading(false);
    }
  }

  return (
    <Dialog title="Impor soal" onClose={onClose}>
      <Field label="Berkas Word" hint="Format .docx. Gambar, tabel, dan rumus ikut terbawa. Berkasnya dibaca di browser ini saja.">
        <input
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          disabled={reading}
          onChange={(e) => {
            void choose(e.target.files?.[0]);
            e.target.value = '';
          }}
          className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-lg file:border file:border-solid file:border-line file:bg-white file:px-4 file:font-semibold"
        />
      </Field>
      {reading && <p role="status" className="mt-2 text-sm text-soft">Membaca berkas…</p>}
      {error && <p role="alert" className="mt-2 font-semibold text-rose-deep">{error}</p>}

      {file ? (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-canvas px-3 py-2">
          <span className="min-w-0 truncate font-semibold">{file.name}</span>
          <Button className="shrink-0 px-3 text-sm" onClick={() => setFile(null)}>Batalkan</Button>
        </div>
      ) : (
        <div className="mt-4">
          <Field label="Atau tempel teksnya" hint="Nomori soalnya, dan tulis kuncinya di baris &quot;Kunci: A&quot;.">
            <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} className={`${inputClass} text-sm`} />
          </Field>
          {!text && <Button className="mt-2" onClick={() => setText(SAMPLE)}>Isi dengan contoh</Button>}
        </div>
      )}

      {warnings.length > 0 && (
        <div className="mt-4 rounded-lg bg-rose-wash px-4 py-3 text-sm">
          <p className="font-semibold">{warnings.length} hal perlu dicek. Bisa dibetulkan setelah ditambahkan.</p>
          <ul className="mt-1 max-h-32 list-disc space-y-1 overflow-y-auto pl-5">
            {warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      )}
      {questions.length > 0 && (
        <ol aria-label="Soal yang dikenali" className="mt-4 max-h-72 divide-y divide-line overflow-y-auto border-y border-line">
          {questions.map((q, i) => (
            <li key={q.id} className="py-2 text-sm">
              <div className="flex gap-3">
                <b className="w-6 shrink-0 text-right tabular-nums">{i + 1}</b>
                <div className="line-clamp-3 min-w-0 flex-1"><Markdown>{q.prompt}</Markdown></div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {q.image && <img src={q.image} alt="" className="size-12 shrink-0 rounded border border-line object-cover" />}
              </div>
              <p className="mt-1 pl-9 text-soft">
                {QUESTION_TYPES[q.type].label}, {keyOf(q) ? `kunci ${keyOf(q)}` : <span className="font-semibold text-rose-deep">belum ada kunci</span>}
                {q.passageId && ', memakai teks bacaan'}
              </p>
            </li>
          ))}
        </ol>
      )}
      <Button tone="primary" className="mt-5 w-full" disabled={questions.length === 0 || reading} onClick={() => onAdd(questions, passages)}>
        {questions.length > 0 ? `Tambahkan ${questions.length} soal${passages.length > 0 ? ` dan ${passages.length} teks bacaan` : ''}` : 'Tambahkan soal'}
      </Button>
    </Dialog>
  );
}
