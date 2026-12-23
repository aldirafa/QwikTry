'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Button, Dialog } from '@/components/ui';
import { useNow, useOnline } from '@/hooks/useDemo';
import { catchUp, closeSection, formatClock, remainingMs } from '@/lib/attempt';
import { updateAttempt } from '@/lib/demo/store';
import { isAnswered } from '@/lib/exam';
import type { Attempt, ExamSession } from '@/lib/types';
import { PassageView } from './PassageView';
import { QuestionView } from './QuestionView';
import { SplitPane } from './SplitPane';

const TEXT_SIZES = [16, 18, 21];
const SIZE_NAMES = ['Kecil', 'Sedang', 'Besar'];
const HEARTBEAT = 5_000;

/** Catat kehadiran peserta: detak berkala, dan setiap kali halaman ujian ditinggalkan. */
function usePresence(update: (change: (attempt: Attempt) => Attempt) => void) {
  useEffect(() => {
    const beat = () => {
      const away = document.visibilityState === 'hidden';
      update((a) => ({ ...a, away, leaves: a.leaves + (away && !a.away ? 1 : 0), lastSeenAt: Date.now() }));
    };
    beat();
    const timer = setInterval(beat, HEARTBEAT);
    document.addEventListener('visibilitychange', beat);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', beat);
    };
  }, [update]);
}

function Count({ value, children }: { value: number; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between border-b border-line py-2">
      <dt>{children}</dt>
      <dd className="font-display text-xl font-bold">{value}</dd>
    </div>
  );
}

export function ExamRunner({ session, attempt }: { session: ExamSession; attempt: Attempt }) {
  const { exam } = session;
  const now = useNow();
  const online = useOnline();
  const [textSize, setTextSize] = useState(0);
  const [panel, setPanel] = useState<'list' | 'finish' | null>(null);
  const [direction, setDirection] = useState<'next' | 'prev' | null>(null);
  const [sure, setSure] = useState(false);

  const { sessionId, participant } = attempt;
  const [update] = useState(() => (change: (attempt: Attempt) => Attempt) =>
    updateAttempt(sessionId, participant.number, (a) => (a.finishedAt === null ? change(a) : a)),
  );
  usePresence(update);

  const section = exam.sections[attempt.sectionIndex];
  const nextSection = exam.sections[attempt.sectionIndex + 1];
  const remaining = remainingMs(attempt, exam, now);
  const timeUp = remaining <= 0;
  useEffect(() => {
    if (timeUp) update((a) => catchUp(a, exam, Date.now()));
  }, [timeUp, update, exam]);

  const { questions } = section;
  const index = Math.max(0, questions.findIndex((q) => q.id === attempt.currentQuestionId));
  const question = questions[index];
  const passage = exam.passages.find((p) => p.id === question.passageId);
  const flagged = attempt.flagged.includes(question.id);
  const unanswered = questions.filter((q) => !isAnswered(q, attempt.answers[q.id])).length;
  const flaggedCount = questions.filter((q) => attempt.flagged.includes(q.id)).length;

  const goTo = (position: number) => {
    setPanel(null);
    setDirection(position === index ? null : position > index ? 'next' : 'prev');
    update((a) => ({ ...a, currentQuestionId: questions[position].id }));
  };

  function closePanel() {
    setPanel(null);
    setSure(false);
  }

  const questionPane = (
    <div key={question.id} className="h-full overflow-x-hidden overflow-y-auto overscroll-contain bg-white" tabIndex={0} role="group" aria-label={`Soal nomor ${index + 1}`}>
      <div className={`p-4 split:p-6 ${direction ? 'animate-next' : ''} ${direction === 'prev' ? '[--from:-1.75rem]' : ''} ${passage ? '' : 'mx-auto max-w-3xl'}`}>
        <QuestionView
          question={question}
          answer={attempt.answers[question.id]}
          seed={exam.shuffleOptions ? attempt.seed : null}
          onAnswer={(answer) => update((a) => ({ ...a, answers: { ...a.answers, [question.id]: answer } }))}
        />
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh flex-col bg-white">
      <header className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2 sm:gap-3 sm:px-5">
        <h1 className="grid size-11 shrink-0 place-items-center rounded-full bg-rose text-xl text-white" aria-label={`Soal nomor ${index + 1}`}>
          {index + 1}
        </h1>
        <div className="min-w-0 leading-tight">
          <p className="truncate font-semibold">{section.title}</p>
          <p className="truncate text-sm text-soft">
            {exam.sections.length > 1 ? `Subtes ${attempt.sectionIndex + 1} dari ${exam.sections.length}` : participant.name}
          </p>
        </div>
        <div role="group" aria-label="Ukuran huruf soal" className="ml-auto hidden items-center sm:flex">
          {TEXT_SIZES.map((size, i) => (
            <button
              key={size}
              type="button"
              aria-label={SIZE_NAMES[i]}
              aria-pressed={textSize === i}
              onClick={() => setTextSize(i)}
              style={{ fontSize: size }}
              className={`grid size-11 place-items-center rounded-lg font-semibold ${textSize === i ? 'bg-canvas' : 'text-soft hover:text-ink'}`}
            >
              A
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setTextSize((value) => (value + 1) % TEXT_SIZES.length)}
          aria-label={`Ukuran huruf ${SIZE_NAMES[textSize].toLowerCase()}. Ketuk untuk mengganti.`}
          className="ml-auto grid size-11 shrink-0 sm:hidden place-items-center rounded-lg border border-line font-semibold hover:border-ink/40"
        >
          <span aria-hidden="true">
            <span className="text-sm">A</span>
            <span className="text-xl">A</span>
          </span>
        </button>
        <p
          role="timer"
          aria-label="Sisa waktu"
          className={`shrink-0 rounded-lg px-2.5 py-1.5 font-display text-lg font-bold tabular-nums transition-colors duration-700 ${remaining < 60_000 ? 'bg-rose text-white' : 'bg-canvas'}`}
        >
          <span className="mr-2 hidden font-sans text-sm font-normal md:inline">Sisa waktu</span>
          {formatClock(remaining)}
        </p>
        <Button onClick={() => setPanel('list')} className="shrink-0 px-3" aria-label="Daftar soal">
          <span aria-hidden="true" className="grid grid-cols-3 gap-0.5">
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} className="size-1.5 rounded-full bg-ink" />
            ))}
          </span>
          <span className="hidden sm:inline">Daftar soal</span>
        </Button>
      </header>

      {!online && (
        <p role="status" className="shrink-0 animate-rise bg-marker px-4 py-1.5 text-center text-sm font-semibold">
          Internet terputus. Lanjutkan saja, jawabanmu tersimpan di perangkat ini.
        </p>
      )}

      <main className="flex min-h-0 flex-1 flex-col" style={{ fontSize: TEXT_SIZES[textSize] }}>
        {passage ? (
          <SplitPane key={passage.id} first={<PassageView passage={passage} />} second={questionPane} />
        ) : (
          questionPane
        )}
      </main>

      <footer className="grid shrink-0 grid-cols-3 gap-2 border-t border-line bg-white px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-5">
        <Button onClick={() => goTo(index - 1)} disabled={index === 0} className="justify-self-start px-3 max-sm:w-full">
          <span className="sm:hidden">Sebelumnya</span>
          <span className="max-sm:hidden">Soal sebelumnya</span>
        </Button>
        <label
          className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg border-2 px-1 font-semibold whitespace-nowrap transition-colors max-sm:text-[0.95rem] has-focus-visible:outline-3 has-focus-visible:outline-active sm:justify-self-center sm:px-5 ${
            flagged ? 'border-marker bg-marker' : 'border-marker bg-white'
          }`}
        >
          <input
            type="checkbox"
            checked={flagged}
            onChange={() =>
              update((a) => ({
                ...a,
                flagged: a.flagged.includes(question.id) ? a.flagged.filter((id) => id !== question.id) : [...a.flagged, question.id],
              }))
            }
            className="size-4 accent-ink"
          />
          Ragu-ragu
        </label>
        {index < questions.length - 1 ? (
          <Button tone="ink" onClick={() => goTo(index + 1)} className="justify-self-end px-3 max-sm:w-full">
            <span className="sm:hidden">Berikutnya</span>
            <span className="max-sm:hidden">Soal berikutnya</span>
          </Button>
        ) : (
          <Button tone="primary" onClick={() => setPanel('finish')} className="justify-self-end px-3 max-sm:w-full">
            {nextSection ? 'Akhiri subtes' : 'Selesai'}
          </Button>
        )}
      </footer>

      {panel === 'list' && (
        <Dialog title="Daftar soal" onClose={closePanel}>
          <ol className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-2">
            {questions.map((q, i) => {
              const answered = isAnswered(q, attempt.answers[q.id]);
              const doubtful = attempt.flagged.includes(q.id);
              return (
                <li key={q.id}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={i === index ? 'step' : undefined}
                    aria-label={`Soal ${i + 1}, ${doubtful ? 'ragu-ragu' : answered ? 'sudah dijawab' : 'belum dijawab'}`}
                    className={`grid size-12 place-items-center rounded-full border-2 text-lg font-bold ${
                      doubtful ? 'border-marker bg-marker' : answered ? 'border-ink bg-ink text-white' : 'border-rose-line text-rose-deep'
                    } ${i === index ? 'ring-3 ring-active ring-offset-2' : ''}`}
                  >
                    {i + 1}
                  </button>
                </li>
              );
            })}
          </ol>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <li className="flex items-center gap-2"><span className="size-3.5 rounded-full bg-ink" />Sudah dijawab</li>
            <li className="flex items-center gap-2"><span className="size-3.5 rounded-full bg-marker" />Ragu-ragu</li>
            <li className="flex items-center gap-2"><span className="size-3.5 rounded-full border-2 border-rose-line" />Belum dijawab</li>
          </ul>
          <Button tone="primary" className="mt-6 w-full" onClick={() => setPanel('finish')}>
            {nextSection ? 'Akhiri subtes' : 'Selesai'}
          </Button>
        </Dialog>
      )}

      {panel === 'finish' && (
        <Dialog title={nextSection ? `Akhiri ${section.title}?` : 'Selesaikan ujian?'} onClose={closePanel}>
          <dl>
            <Count value={questions.length - unanswered}>Sudah dijawab</Count>
            <Count value={unanswered}>Belum dijawab</Count>
            <Count value={flaggedCount}>Ditandai ragu-ragu</Count>
          </dl>
          <p className="mt-4">
            {nextSection
              ? `Setelah ini kamu lanjut ke ${nextSection.title} dan tidak bisa kembali ke subtes ini.`
              : 'Setelah selesai, jawabanmu tidak bisa diubah lagi.'}
          </p>
          <label className="mt-4 flex min-h-11 items-center gap-3 font-semibold">
            <input type="checkbox" checked={sure} onChange={(event) => setSure(event.target.checked)} className="size-5 accent-ink" />
            Saya sudah memeriksa jawaban saya
          </label>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button onClick={closePanel}>Kembali mengerjakan</Button>
            <Button
              tone="primary"
              disabled={!sure}
              onClick={() => {
                closePanel();
                update((a) => closeSection(a, exam, Date.now()));
              }}
            >
              {nextSection ? 'Akhiri subtes' : 'Selesaikan ujian'}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
