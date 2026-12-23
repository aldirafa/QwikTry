'use client';

import { useId, useState } from 'react';
import { Button, Field, inputClass } from '@/components/ui';
import { blankQuestion, LETTERS, newId, QUESTION_TYPES } from '@/lib/exam';
import { shrinkImage } from '@/lib/image';
import type { JudgmentQuestion, MultiQuestion, Passage, Question, QuestionType, SingleQuestion } from '@/lib/types';

type Editor<Q extends Question> = { question: Q; onChange: (question: Q) => void };

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="grid size-11 shrink-0 place-items-center rounded-lg text-xl text-soft hover:bg-rose-wash hover:text-rose-deep">
      ×
    </button>
  );
}

function OptionsEditor({ question, onChange }: Editor<SingleQuestion | MultiQuestion>) {
  const name = useId();
  const isKey = (id: string) => (question.type === 'single' ? question.correctId === id : question.correctIds.includes(id));

  function toggleKey(id: string) {
    if (question.type === 'single') onChange({ ...question, correctId: id });
    else onChange({ ...question, correctIds: isKey(id) ? question.correctIds.filter((other) => other !== id) : [...question.correctIds, id] });
  }

  function remove(id: string) {
    const options = question.options.filter((o) => o.id !== id);
    if (question.type === 'single') onChange({ ...question, options });
    else onChange({ ...question, options, correctIds: question.correctIds.filter((other) => other !== id) });
  }

  return (
    <fieldset>
      <legend className="font-semibold">Pilihan jawaban</legend>
      <p className="mb-2 text-sm text-soft">
        {question.type === 'single' ? 'Ketuk huruf untuk menandai kuncinya.' : 'Ketuk huruf untuk menandai semua kuncinya, minimal dua.'}
      </p>
      <div className="space-y-2">
        {question.options.map((option, i) => (
          <div key={option.id} className="flex items-center gap-2">
            <label
              className={`grid size-11 shrink-0 place-items-center border-2 font-bold has-focus-visible:outline-3 has-focus-visible:outline-active ${question.type === 'multi' ? 'rounded-lg' : 'rounded-full'} ${
                isKey(option.id) ? 'border-good bg-good text-white' : 'border-rose-line text-rose-deep hover:bg-rose-wash'
              }`}
            >
              <input
                type={question.type === 'multi' ? 'checkbox' : 'radio'}
                name={name}
                checked={isKey(option.id)}
                onChange={() => toggleKey(option.id)}
                aria-label={`${LETTERS[i]} adalah kunci jawaban`}
                className="sr-only"
              />
              {LETTERS[i]}
            </label>
            <input
              value={option.text}
              aria-label={`Teks pilihan ${LETTERS[i]}`}
              onChange={(e) => onChange({ ...question, options: question.options.map((o) => (o.id === option.id ? { ...o, text: e.target.value } : o)) })}
              className={inputClass}
            />
            <RemoveButton label={`Hapus pilihan ${LETTERS[i]}`} onClick={() => remove(option.id)} />
          </div>
        ))}
      </div>
      {question.options.length < 8 && (
        <Button className="mt-2" onClick={() => onChange({ ...question, options: [...question.options, { id: newId(), text: '' }] })}>Tambah pilihan</Button>
      )}
    </fieldset>
  );
}

function StatementsEditor({ question, onChange }: Editor<JudgmentQuestion>) {
  const setLabel = (index: 0 | 1, value: string) => {
    const labels: [string, string] = [...question.labels];
    labels[index] = value;
    onChange({ ...question, labels });
  };
  const update = (id: string, change: { text?: string; answer?: boolean }) =>
    onChange({ ...question, statements: question.statements.map((s) => (s.id === id ? { ...s, ...change } : s)) });

  return (
    <fieldset>
      <legend className="mb-2 font-semibold">Pernyataan</legend>
      <div className="mb-3 grid grid-cols-2 gap-2">
        <Field label="Label pertama"><input value={question.labels[0]} onChange={(e) => setLabel(0, e.target.value)} className={inputClass} /></Field>
        <Field label="Label kedua"><input value={question.labels[1]} onChange={(e) => setLabel(1, e.target.value)} className={inputClass} /></Field>
      </div>
      <div className="space-y-2">
        {question.statements.map((statement, i) => (
          <div key={statement.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <input
              value={statement.text}
              aria-label={`Pernyataan ${i + 1}`}
              onChange={(e) => update(statement.id, { text: e.target.value })}
              className={inputClass}
            />
            <select
              value={String(statement.answer)}
              aria-label={`Kunci pernyataan ${i + 1}`}
              onChange={(e) => update(statement.id, { answer: e.target.value === 'true' })}
              className={`${inputClass} max-w-40 font-semibold text-good`}
            >
              <option value="true">{question.labels[0]}</option>
              <option value="false">{question.labels[1]}</option>
            </select>
            <RemoveButton label={`Hapus pernyataan ${i + 1}`} onClick={() => onChange({ ...question, statements: question.statements.filter((s) => s.id !== statement.id) })} />
          </div>
        ))}
      </div>
      <Button className="mt-2" onClick={() => onChange({ ...question, statements: [...question.statements, { id: newId(), text: '', answer: true }] })}>Tambah pernyataan</Button>
    </fieldset>
  );
}

export function QuestionForm({ question, passages, onChange }: Editor<Question> & { passages: Passage[] }) {
  const [imageError, setImageError] = useState('');

  async function attach(file: File | undefined) {
    if (!file) return;
    try {
      onChange({ ...question, image: await shrinkImage(file) });
      setImageError('');
    } catch (cause) {
      setImageError((cause as Error).message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
        <Field label="Tipe soal">
          <select value={question.type} onChange={(e) => onChange(blankQuestion(e.target.value as QuestionType, question))} className={inputClass}>
            {Object.entries(QUESTION_TYPES).map(([type, { label }]) => (
              <option key={type} value={type}>{label}</option>
            ))}
          </select>
        </Field>
        <Field label="Bobot">
          <input
            type="number"
            min={0.5}
            step={0.5}
            value={question.points || ''}
            onChange={(e) => onChange({ ...question, points: Number(e.target.value) })}
            className={inputClass}
          />
        </Field>
      </div>
      {passages.length > 0 && (
        <Field label="Teks bacaan" hint="Teks tampil di sebelah soal.">
          <select value={question.passageId ?? ''} onChange={(e) => onChange({ ...question, passageId: e.target.value || undefined })} className={inputClass}>
            <option value="">Tanpa teks bacaan</option>
            {passages.map((p) => (
              <option key={p.id} value={p.id}>{p.title || 'Tanpa judul'}</option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Pertanyaan" hint="**tebal**, *miring*, dan rumus seperti $x^2 + 1$ langsung terlihat di pratinjau.">
        <textarea rows={5} value={question.prompt} onChange={(e) => onChange({ ...question, prompt: e.target.value })} className={inputClass} />
      </Field>

      {(question.type === 'single' || question.type === 'multi') && <OptionsEditor question={question} onChange={onChange} />}
      {question.type === 'judgment' && <StatementsEditor question={question} onChange={onChange} />}
      {question.type === 'short' && (
        <Field label="Jawaban yang diterima" hint="Satu jawaban per baris. Huruf besar, spasi ganda, dan koma desimal tidak berpengaruh.">
          <textarea rows={3} value={question.accepted.join('\n')} onChange={(e) => onChange({ ...question, accepted: e.target.value.split('\n') })} className={inputClass} />
        </Field>
      )}

      <Field label="Gambar" hint="Opsional. Foto besar diperkecil otomatis.">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            void attach(e.target.files?.[0]);
            e.target.value = '';
          }}
          className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-lg file:border file:border-solid file:border-line file:bg-white file:px-4 file:font-semibold"
        />
      </Field>
      {imageError && <p role="alert" className="font-semibold text-rose-deep">{imageError}</p>}
      {question.image && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 basis-60">
            <Field label="Keterangan gambar" hint="Dibacakan untuk peserta tunanetra.">
              <input value={question.imageAlt ?? ''} onChange={(e) => onChange({ ...question, imageAlt: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Button tone="danger" onClick={() => onChange({ ...question, image: undefined, imageAlt: undefined })}>Hapus gambar</Button>
        </div>
      )}
      <Field label="Pembahasan" hint="Opsional. Tampil setelah peserta selesai.">
        <textarea rows={3} value={question.explanation ?? ''} onChange={(e) => onChange({ ...question, explanation: e.target.value || undefined })} className={inputClass} />
      </Field>
    </div>
  );
}
