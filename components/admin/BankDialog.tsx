'use client';

import { useEffect, useState } from 'react';
import { Markdown } from '@/components/Markdown';
import { Button, Dialog, Field, inputClass } from '@/components/ui';
import type { BankFilter, BankItem, BankRef, Picked } from '@/lib/bank';
import { keyText, QUESTION_TYPES } from '@/lib/exam';
import type { QuestionType } from '@/lib/types';

/** Asal soal: server sekolah, atau browser di demo. */
export interface Bank {
  search: (filter: BankFilter) => Promise<BankItem[]>;
  pick: (refs: BankRef[]) => Promise<Picked>;
}

const SEARCH_DELAY = 300;
const idOf = ({ examId, questionId }: BankRef) => `${examId}/${questionId}`;

export function BankDialog({ bank, examId, onAdd, onClose }: { bank: Bank; examId: string; onAdd: (picked: Picked) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState<QuestionType | ''>('');
  const [items, setItems] = useState<BankItem[] | null>(null);
  // Pilihan bertahan walau pencariannya diganti.
  const [chosen, setChosen] = useState<BankRef[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      bank.search({ query, type, excludeExamId: examId }).then(
        (found) => {
          if (!active) return;
          setItems(found);
          setError('');
        },
        (cause: Error) => active && setError(cause.message),
      );
    }, SEARCH_DELAY);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [bank, examId, query, type]);

  const isChosen = (item: BankRef) => chosen.some((c) => idOf(c) === idOf(item));
  const toggle = ({ examId, questionId }: BankRef) =>
    setChosen((list) => (isChosen({ examId, questionId }) ? list.filter((c) => idOf(c) !== idOf({ examId, questionId })) : [...list, { examId, questionId }]));

  async function add() {
    setBusy(true);
    try {
      const picked = await bank.pick(chosen);
      if (picked.questions.length === 0) throw new Error('Soalnya sudah tidak ada. Cari lagi.');
      onAdd(picked);
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  }

  return (
    <Dialog title="Ambil dari bank soal" onClose={onClose}>
      <p className="mb-4 text-soft">Bank soal berisi soal dari semua ujian lain yang bisa kamu buka. Soal yang diambil disalin, jadi mengubahnya tidak mengubah ujian asalnya.</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Field label="Cari"><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Kata di soal, judul, atau mata pelajaran" className={inputClass} /></Field>
        <Field label="Tipe soal">
          <select value={type} onChange={(e) => setType(e.target.value as QuestionType | '')} className={inputClass}>
            <option value="">Semua tipe</option>
            {Object.entries(QUESTION_TYPES).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
      </div>
      {error && <p role="alert" className="mt-3 font-semibold text-rose-deep">{error}</p>}
      {items && (
        <ul aria-label="Hasil pencarian" className="mt-4 max-h-80 divide-y divide-line overflow-y-auto border-y border-line">
          {items.map((item) => (
            <li key={idOf(item)}>
              <label className={`flex gap-3 px-2 py-3 text-sm ${isChosen(item) ? 'bg-canvas' : ''}`}>
                <input type="checkbox" checked={isChosen(item)} onChange={() => toggle(item)} className="mt-0.5 size-5 shrink-0 accent-ink" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-3"><Markdown>{item.question.prompt}</Markdown></span>
                  <span className="mt-1 block text-soft">
                    {QUESTION_TYPES[item.question.type].label}, kunci {keyText(item.question) || 'belum ada'}
                    {item.question.passageId && ', dengan teks bacaan'}
                    {item.hasImage && ', bergambar'}
                  </span>
                  <span className="block truncate text-soft">Dari {item.examTitle || 'ujian tanpa judul'}</span>
                </span>
              </label>
            </li>
          ))}
          {items.length === 0 && <li className="p-6 text-center text-soft">{query || type ? 'Tidak ada soal yang cocok. Coba kata lain.' : 'Belum ada soal di ujian lain.'}</li>}
        </ul>
      )}
      <Button tone="primary" className="mt-5 w-full" disabled={chosen.length === 0 || busy} onClick={() => void add()}>
        {chosen.length > 0 ? `Tambahkan ${chosen.length} soal` : 'Pilih soalnya dulu'}
      </Button>
    </Dialog>
  );
}
