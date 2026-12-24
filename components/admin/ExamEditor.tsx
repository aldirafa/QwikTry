'use client';

import { useRef, useState, type ReactNode } from 'react';
import { PassageView } from '@/components/exam/PassageView';
import { QuestionView } from '@/components/exam/QuestionView';
import { Button, ButtonLink, Dialog, Field, inputClass } from '@/components/ui';
import { addToExam, type Picked } from '@/lib/bank';
import { allQuestions, blankQuestion, examProblems, newId, questionProblem, QUESTION_TYPES } from '@/lib/exam';
import type { Answer, Exam, Passage, Question, Section } from '@/lib/types';
import { AiDialog } from './AiDialog';
import { BankDialog, type Bank } from './BankDialog';
import { ImageField } from './ImageField';
import { ImportDialog } from './ImportDialog';
import { QuestionForm } from './QuestionForm';

/** Daftar soal cukup satu baris teks polos, tanpa tanda tebal dan miring. */
const plain = (text: string) => text.replace(/(\*+)(\S(?:.*?\S)?)\1/g, '$2');

const move = <T,>(items: T[], from: number, to: number) => {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** Pratinjau yang bisa dicoba: komponennya sama persis dengan layar peserta. */
function Preview({ question, passage }: { question: Question; passage?: Passage }) {
  const [answer, setAnswer] = useState<Answer | undefined>();
  return (
    <section aria-label="Pratinjau soal" className="rounded-xl border border-rose-line bg-white p-4 sm:p-5 xl:sticky xl:top-4 xl:max-h-[calc(100dvh-2rem)] xl:overflow-y-auto">
      <h2 className="mb-3 text-lg">Tampilan di layar peserta</h2>
      {passage && (
        <div className="mb-4 max-h-56 overflow-y-auto rounded-lg bg-canvas p-4 text-[0.95em]">
          <PassageView passage={passage} />
        </div>
      )}
      <QuestionView question={question} answer={answer} onAnswer={setAnswer} seed={null} />
    </section>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-start gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-5 shrink-0 accent-ink" />
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="block text-sm text-soft">{hint}</span>
      </span>
    </label>
  );
}

interface EditorProps {
  exam: Exam;
  save: (exam: Exam) => void;
  backHref: string;
  /** Kabar penyimpanan. Bernada peringatan jika `failed`. */
  status: string;
  failed?: boolean;
  /** Dialog untuk membuka sesi dari ujian ini. */
  sessionDialog: (close: () => void) => ReactNode;
  bank: Bank;
  /** Izin sekolah untuk memakai AI. */
  aiAllowed: boolean;
  /** Matikan selama masih ada perubahan yang belum tersimpan. */
  canOpen?: boolean;
}

export function ExamEditor({ exam, save, backHref, status, failed = false, sessionDialog, bank, aiAllowed, canOpen = true }: EditorProps) {
  const [selectedId, setSelectedId] = useState<string | null>(allQuestions(exam)[0]?.id ?? null);
  const [importInto, setImportInto] = useState<string | null>(null);
  const [aiInto, setAiInto] = useState<string | null>(null);
  const [bankInto, setBankInto] = useState<string | null>(null);
  const [passageId, setPassageId] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const form = useRef<HTMLElement>(null);

  const problems = examProblems(exam);
  const numbered = allQuestions(exam);
  const section = exam.sections.find((s) => s.questions.some((q) => q.id === selectedId));
  const position = section?.questions.findIndex((q) => q.id === selectedId) ?? -1;
  const question = section?.questions[position];
  const passage = exam.passages.find((p) => p.id === passageId);

  const change = (patch: Partial<Exam>) => save({ ...exam, ...patch });
  const changeSection = (id: string, patch: Partial<Section>) =>
    change({ sections: exam.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const changePassage = (id: string, patch: Partial<Passage>) =>
    change({ passages: exam.passages.map((p) => (p.id === id ? { ...p, ...patch } : p)) });

  function addQuestions(sectionId: string, picked: Picked) {
    save(addToExam(exam, sectionId, picked));
    setSelectedId(picked.questions[0].id);
    setBankInto(null);
    setAiInto(null);
    setImportInto(null);
  }

  function select(id: string) {
    setSelectedId(id);
    // Di layar sempit formulirnya ada di bawah daftar, jadi bawa pengguna ke sana.
    if (!window.matchMedia('(min-width: 64rem)').matches) {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      form.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    }
  }

  /** Setujui draf ini, lalu lanjut ke draf berikutnya. */
  function approve() {
    if (!question || !section) return;
    changeSection(section.id, { questions: section.questions.map((q) => (q.id === question.id ? { ...q, draft: undefined } : q)) });
    const at = numbered.indexOf(question);
    const next = [...numbered.slice(at + 1), ...numbered.slice(0, at)].find((q) => q.draft !== undefined);
    if (next) select(next.id);
  }

  function removeQuestion() {
    if (!section) return;
    const questions = section.questions.filter((q) => q.id !== selectedId);
    changeSection(section.id, { questions });
    setSelectedId((questions[position] ?? questions[position - 1])?.id ?? null);
  }

  function removePassage(id: string) {
    change({
      passages: exam.passages.filter((p) => p.id !== id),
      sections: exam.sections.map((s) => ({
        ...s,
        questions: s.questions.map((q) => (q.passageId === id ? { ...q, passageId: undefined } : q)),
      })),
    });
    setPassageId(null);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">{exam.title || 'Tanpa judul'}</h1>
        <div className="flex gap-2">
          <ButtonLink href={backHref}>Kembali</ButtonLink>
          <Button tone="primary" disabled={problems.length > 0 || !canOpen} onClick={() => setOpening(true)}>Buka sesi</Button>
        </div>
      </div>
      <p role={failed ? 'alert' : undefined} className={failed ? 'mt-2 font-semibold text-rose-deep' : 'mt-1 text-sm text-soft'}>{status}</p>

      {problems.length > 0 && (
        <details className="mt-4 rounded-xl bg-rose-wash px-4 py-3">
          <summary className="font-semibold">{problems.length} hal perlu dilengkapi sebelum sesi bisa dibuka</summary>
          <ul className="mt-2 list-disc pl-5">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
        </details>
      )}

      <details className="mt-4 rounded-xl border border-line bg-white px-4 py-3" open={numbered.length === 0}>
        <summary className="font-semibold">Pengaturan ujian</summary>
        <div className="mt-4 grid gap-4 pb-2 md:grid-cols-2">
          <Field label="Judul"><input value={exam.title} onChange={(e) => change({ title: e.target.value })} className={inputClass} /></Field>
          <Field label="Mata pelajaran"><input value={exam.subject} onChange={(e) => change({ subject: e.target.value })} className={inputClass} /></Field>
          <Toggle label="Acak pilihan jawaban" hint="Urutannya berbeda untuk setiap peserta." checked={exam.shuffleOptions} onChange={(shuffleOptions) => change({ shuffleOptions })} />
          <Toggle label="Beri nilai sebagian" hint="Jika dimatikan, soal kompleks harus benar semua." checked={exam.partialCredit} onChange={(partialCredit) => change({ partialCredit })} />
          <Toggle label="Tampilkan pembahasan" hint="Peserta melihat kunci dan pembahasan setelah selesai." checked={exam.showReview} onChange={(showReview) => change({ showReview })} />
        </div>
      </details>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)_24rem]">
        <nav aria-label="Daftar soal" className="space-y-5 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto lg:p-1">
          {exam.sections.map((s) => (
            <section key={s.id}>
              <div className="mb-2 flex items-center gap-2">
                <input aria-label="Nama bagian" value={s.title} onChange={(e) => changeSection(s.id, { title: e.target.value })} className={`${inputClass} min-w-0 flex-1 font-semibold`} />
                <input
                  aria-label={`Durasi ${s.title} dalam menit`}
                  type="number"
                  min={1}
                  value={s.minutes || ''}
                  onChange={(e) => changeSection(s.id, { minutes: Number(e.target.value) })}
                  className={`${inputClass} max-w-20 px-2 text-center`}
                />
                <span className="text-sm text-soft">menit</span>
              </div>
              <ol className="space-y-1">
                {s.questions.map((q) => (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => select(q.id)}
                      aria-current={q.id === selectedId ? 'true' : undefined}
                      className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left transition-colors ${q.id === selectedId ? 'bg-ink text-white' : 'hover:bg-white'}`}
                    >
                      <b className="w-6 shrink-0 text-right tabular-nums">{numbered.indexOf(q) + 1}</b>
                      <span className="min-w-0">
                        <span className="block truncate leading-tight">{plain(q.prompt) || 'Belum ada pertanyaan'}</span>
                        <span className={`block text-xs ${q.id === selectedId ? 'text-white/75' : 'text-soft'}`}>{QUESTION_TYPES[q.type].label}{q.draft !== undefined && ', draf AI'}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button className="px-2 text-sm" onClick={() => addQuestions(s.id, { questions: [blankQuestion('single')], passages: [] })}>Tambah soal</Button>
                <Button className="px-2 text-sm" onClick={() => setImportInto(s.id)}>Impor soal</Button>
                <Button className="px-2 text-sm" onClick={() => setBankInto(s.id)}>Bank soal</Button>
                <Button className="px-2 text-sm" onClick={() => setAiInto(s.id)}>Bantuan AI</Button>
              </div>
              {exam.sections.length > 1 && s.questions.length === 0 && (
                <Button tone="danger" className="mt-2 w-full text-sm" onClick={() => change({ sections: exam.sections.filter((other) => other.id !== s.id) })}>Hapus bagian kosong</Button>
              )}
            </section>
          ))}
          <Button
            className="w-full text-sm"
            onClick={() => change({ sections: [...exam.sections, { id: newId(), title: `Bagian ${exam.sections.length + 1}`, minutes: 15, questions: [] }] })}
          >
            Tambah subtes dengan timer sendiri
          </Button>
          <section>
            <h2 className="mb-2 text-lg">Teks bacaan</h2>
            <ul className="space-y-1">
              {exam.passages.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setPassageId(p.id)} className="group flex min-h-11 w-full items-center gap-3 rounded-lg border border-line bg-white px-3 text-left transition hover:border-ink/40 active:scale-98">
                    <span className="min-w-0 flex-1 truncate">{p.title || 'Tanpa judul'}</span>
                    <span className="text-sm font-semibold text-active underline-offset-4 group-hover:underline">Edit</span>
                  </button>
                </li>
              ))}
            </ul>
            <Button
              className="mt-1 w-full text-sm"
              onClick={() => {
                const id = newId();
                change({ passages: [...exam.passages, { id, title: '', body: '' }] });
                setPassageId(id);
              }}
            >
              Tambah teks bacaan
            </Button>
          </section>
        </nav>

        {question && section ? (
          <>
            <section ref={form} className="min-w-0 scroll-mt-3 rounded-xl border border-line bg-white p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <h2 className="mr-auto text-xl">Soal {numbered.indexOf(question) + 1}</h2>
                <Button className="px-3 text-sm" disabled={position === 0} onClick={() => changeSection(section.id, { questions: move(section.questions, position, position - 1) })}>Naikkan</Button>
                <Button className="px-3 text-sm" disabled={position === section.questions.length - 1} onClick={() => changeSection(section.id, { questions: move(section.questions, position, position + 1) })}>Turunkan</Button>
                <Button tone="danger" className="px-3 text-sm" onClick={removeQuestion}>Hapus</Button>
              </div>
              {question.draft !== undefined && (
                <div className="mb-5 rounded-lg bg-marker/30 p-4">
                  <p><b>Draf AI.</b> Kerjakan sendiri soalnya, lalu cocokkan kunci dan pembahasannya.{question.passageId && ' Periksa juga teks bacaannya.'}</p>
                  {question.draft && <p className="mt-1">Catatan dari AI: {question.draft}</p>}
                  <Button tone="ink" className="mt-3" disabled={questionProblem(question) !== null} onClick={approve}>Sudah benar, setujui</Button>
                  {questionProblem(question) && <p className="mt-2 text-sm font-semibold text-rose-deep">Lengkapi dulu: {questionProblem(question)}.</p>}
                </div>
              )}
              <QuestionForm
                key={question.id}
                question={question}
                passages={exam.passages}
                onChange={(next) => changeSection(section.id, { questions: section.questions.map((q) => (q.id === next.id ? next : q)) })}
              />
            </section>
            <div className="min-w-0 self-stretch lg:col-start-2 xl:col-start-auto">
              <Preview key={`${question.id}-${question.type}`} question={question} passage={exam.passages.find((p) => p.id === question.passageId)} />
            </div>
          </>
        ) : (
          <div className="rounded-xl border-2 border-dashed border-rose-line p-8 text-center xl:col-span-2">
            <h2 className="text-xl">Mulai dari soal pertama</h2>
            <p className="mx-auto mt-1 max-w-md text-soft">Sudah punya soal di Word? Pilih berkasnya, atau salin dan tempel. Tipe soal dan kuncinya dikenali otomatis.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button tone="primary" onClick={() => setImportInto(exam.sections[0].id)}>Impor soal</Button>
              <Button onClick={() => setBankInto(exam.sections[0].id)}>Bank soal</Button>
              <Button onClick={() => setAiInto(exam.sections[0].id)}>Bantuan AI</Button>
              <Button onClick={() => addQuestions(exam.sections[0].id, { questions: [blankQuestion('single')], passages: [] })}>Tulis satu per satu</Button>
            </div>
          </div>
        )}
      </div>

      {importInto && <ImportDialog onAdd={(questions, passages) => addQuestions(importInto, { questions, passages })} onClose={() => setImportInto(null)} />}
      {aiInto && <AiDialog allowed={aiAllowed} onAdd={(picked) => addQuestions(aiInto, picked)} onClose={() => setAiInto(null)} />}
      {bankInto && <BankDialog bank={bank} examId={exam.id} onAdd={(picked) => addQuestions(bankInto, picked)} onClose={() => setBankInto(null)} />}
      {opening && sessionDialog(() => setOpening(false))}
      {passage && (
        <Dialog title="Teks bacaan" onClose={() => setPassageId(null)}>
          <div className="space-y-4">
            <Field label="Judul"><input value={passage.title} onChange={(e) => changePassage(passage.id, { title: e.target.value })} className={inputClass} /></Field>
            <Field label="Isi" hint="Pisahkan paragraf dengan satu baris kosong. Tabel dan rumus didukung.">
              <textarea rows={12} value={passage.body} onChange={(e) => changePassage(passage.id, { body: e.target.value })} className={inputClass} />
            </Field>
            <ImageField value={passage} onChange={({ image, imageAlt }) => changePassage(passage.id, { image, imageAlt })} />
            <Field label="Sumber" hint="Cantumkan sumber, dan pastikan teksnya boleh dipakai.">
              <input value={passage.source ?? ''} onChange={(e) => changePassage(passage.id, { source: e.target.value || undefined })} className={inputClass} />
            </Field>
          </div>
          <div className="mt-5 flex justify-between gap-2">
            <Button tone="danger" onClick={() => removePassage(passage.id)}>Hapus teks</Button>
            <Button tone="ink" onClick={() => setPassageId(null)}>Selesai</Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
