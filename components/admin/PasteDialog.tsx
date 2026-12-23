'use client';

import { useState } from 'react';
import { Button, Dialog, Field, inputClass } from '@/components/ui';
import { QUESTION_TYPES } from '@/lib/exam';
import { parsePastedQuestions } from '@/lib/paste-import';
import type { Question } from '@/lib/types';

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

export function PasteDialog({ onAdd, onClose }: { onAdd: (questions: Question[]) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const { questions, warnings } = parsePastedQuestions(text);
  return (
    <Dialog title="Tempel soal" onClose={onClose}>
      <Field label="Soal dari Word, WhatsApp, atau catatan" hint="Nomori soalnya, dan tulis kuncinya di baris &quot;Kunci: A&quot;.">
        <textarea rows={11} value={text} onChange={(e) => setText(e.target.value)} className={`${inputClass} text-sm`} />
      </Field>
      {!text && <Button className="mt-2" onClick={() => setText(SAMPLE)}>Isi dengan contoh</Button>}
      {questions.length > 0 && (
        <ol className="mt-4 max-h-48 divide-y divide-line overflow-y-auto border-y border-line">
          {questions.map((q, i) => (
            <li key={i} className="flex justify-between gap-4 py-2 text-sm">
              <span className="truncate">{q.prompt}</span>
              <span className="shrink-0 font-semibold">{QUESTION_TYPES[q.type].label}</span>
            </li>
          ))}
        </ol>
      )}
      {warnings.length > 0 && (
        <ul className="mt-3 text-sm font-semibold text-rose-deep">
          {warnings.map((w) => <li key={w}>{w} Bisa dilengkapi setelah ditambahkan.</li>)}
        </ul>
      )}
      <Button tone="primary" className="mt-5 w-full" disabled={questions.length === 0} onClick={() => onAdd(questions)}>
        {questions.length > 0 ? `Tambahkan ${questions.length} soal` : 'Tambahkan soal'}
      </Button>
    </Dialog>
  );
}
