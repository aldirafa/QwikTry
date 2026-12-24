'use client';

import { useMemo, useState } from 'react';
import { Button, Dialog, Field, inputClass } from '@/components/ui';
import { stackImages } from '@/lib/image';
import { parsePastedQuestions } from '@/lib/question-import';
import type { Passage, Question } from '@/lib/types';
import { QuestionList } from './QuestionList';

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

      <QuestionList questions={questions} warnings={warnings} />
      <Button tone="primary" className="mt-5 w-full" disabled={questions.length === 0 || reading} onClick={() => onAdd(questions, passages)}>
        {questions.length > 0 ? `Tambahkan ${questions.length} soal${passages.length > 0 ? ` dan ${passages.length} teks bacaan` : ''}` : 'Tambahkan soal'}
      </Button>
    </Dialog>
  );
}
