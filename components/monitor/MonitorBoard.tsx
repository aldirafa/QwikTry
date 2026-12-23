'use client';

import { useState } from 'react';
import { Button, ButtonLink, Dialog } from '@/components/ui';
import { useNow } from '@/hooks/useDemo';
import { answeredCount, attemptStatus, formatClock, remainingMs, STATUS_LABELS, type AttemptStatus } from '@/lib/attempt';
import { DEMO_TOKENS, VISITOR } from '@/lib/demo/seed';
import { deleteAttempt, isSimulated, restartSimulation, sessionRows, superviseAttempt, type DemoState, type Row } from '@/lib/demo/store';
import { downloadFile, fileSlug } from '@/lib/download';
import { allQuestions, isAnswered } from '@/lib/exam';
import { resultsCsv } from '@/lib/results-csv';
import { scoreExam } from '@/lib/scoring';
import type { Attempt, Exam, ExamSession } from '@/lib/types';
import { sessionWindow } from './SessionList';

const STATUS_STYLE: Record<AttemptStatus, string> = {
  absent: 'text-soft',
  working: 'text-good',
  away: 'bg-marker text-ink',
  offline: 'bg-rose text-white',
  finished: 'bg-ink text-white',
};
const STATUS_ORDER = Object.keys(STATUS_LABELS) as AttemptStatus[];

/** Satu bulatan per soal, seperti lembar jawab komputer yang terisi perlahan. */
function AnswerSheet({ exam, attempt }: { exam: Exam; attempt?: Attempt }) {
  return (
    <div className="flex flex-wrap gap-1" aria-hidden="true">
      {allQuestions(exam).map((q, i) => {
        const doubtful = attempt?.flagged.includes(q.id);
        const answered = attempt && isAnswered(q, attempt.answers[q.id]);
        const current = attempt?.finishedAt === null && attempt.currentQuestionId === q.id;
        return (
          <span
            key={q.id}
            className={`grid size-6 place-items-center rounded-full border-[1.5px] text-xs font-bold transition duration-500 ease-spring ${
              doubtful ? 'border-marker bg-marker' : answered ? 'border-ink bg-ink text-white' : 'scale-85 border-rose-line text-rose-deep/70'
            } ${current ? 'ring-2 ring-active ring-offset-1' : ''}`}
          >
            {i + 1}
          </span>
        );
      })}
    </div>
  );
}

function ParticipantRow({ row, session, now, showScore, onOpen }: { row: Row; session: ExamSession; now: number; showScore: boolean; onOpen: () => void }) {
  const { exam } = session;
  const { participant, attempt } = row;
  const status = attemptStatus(attempt, now);
  const total = allQuestions(exam).length;
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-2.5 lg:grid-cols-[13rem_1fr_8.5rem_5rem_7rem_6rem]">
      <div className="min-w-0">
        <p className="truncate font-semibold">{participant.name}</p>
        <p className="text-sm text-soft">{participant.number}</p>
      </div>
      <div className="col-span-2 row-start-2 lg:col-span-1 lg:row-start-auto">
        <AnswerSheet exam={exam} attempt={attempt} />
        <p className="sr-only">{attempt ? `${answeredCount(attempt, exam)} dari ${total} soal terjawab` : 'Belum ada jawaban'}</p>
      </div>
      <p className="justify-self-end lg:justify-self-start">
        <span className={`inline-block rounded-md py-0.5 text-sm font-semibold ${status === 'working' || status === 'absent' ? '' : 'px-2'} ${STATUS_STYLE[status]}`}>
          {STATUS_LABELS[status]}
        </span>
      </p>
      <p className="font-semibold tabular-nums max-lg:text-sm">
        {showScore
          ? attempt && `${scoreExam(exam, attempt.answers).percent}%`
          : attempt?.finishedAt === null && formatClock(remainingMs(attempt, exam, now))}
      </p>
      <p className="text-sm max-lg:hidden">{attempt && attempt.leaves > 0 && `Keluar ${attempt.leaves} kali`}</p>
      <div className="justify-self-end">
        {attempt && <Button onClick={onOpen} className="px-3 text-sm" aria-label={`Kelola ${participant.name}`}>Kelola</Button>}
      </div>
    </li>
  );
}

export function MonitorBoard({ state, session }: { state: DemoState; session: ExamSession }) {
  const now = useNow();
  const [filter, setFilter] = useState<AttemptStatus | null>(null);
  const [showScore, setShowScore] = useState(false);
  const [openNumber, setOpenNumber] = useState<string | null>(null);
  const { exam } = session;

  const rows = sessionRows(state, session, now);
  const countOf = (status: AttemptStatus) => rows.filter((row) => attemptStatus(row.attempt, now) === status).length;
  const visible = filter ? rows.filter((row) => attemptStatus(row.attempt, now) === filter) : rows;
  // Peserta demo naik ke atas supaya pengunjung langsung melihat barisnya sendiri.
  const sorted = [...visible].sort((a, b) => Number(b.participant.number === VISITOR.number) - Number(a.participant.number === VISITOR.number));
  const open = rows.find((row) => row.participant.number === openNumber);
  const visitorJoined = rows.some((row) => row.attempt && !isSimulated(session, row.participant.number));

  function act(change: (attempt: Attempt) => Attempt) {
    if (open?.attempt) superviseAttempt(open.attempt, change);
    setOpenNumber(null);
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="text-3xl">{session.name}</h1>
          <p>{exam.title}</p>
          <p className="text-sm text-soft">Token berlaku {sessionWindow(session)}</p>
        </div>
        <div className="flex overflow-hidden rounded-xl border border-rose-line bg-white">
          <div className="timing-marks w-2.5" aria-hidden="true" />
          <p className="px-4 py-2">
            <span className="block text-sm text-soft">Token</span>
            <span className="font-display text-4xl leading-none font-extrabold tracking-[0.15em]">{session.token}</span>
          </p>
        </div>
      </div>

      {session.token === DEMO_TOKENS.tka && !visitorJoined && (
        <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-rose-wash px-4 py-3">
          Peserta di bawah ini simulasi. Ikut ujiannya di tab lain, lalu lihat barismu bergerak di sini.
          <ButtonLink href={`/peserta?nomor=${VISITOR.number}&token=${session.token}`} target="_blank" tone="primary">Ikut sebagai peserta</ButtonLink>
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Button tone={filter === null ? 'ink' : 'plain'} aria-pressed={filter === null} onClick={() => setFilter(null)}>
          Semua <b className="tabular-nums">{rows.length}</b>
        </Button>
        {STATUS_ORDER.map((status) => (
          <Button key={status} tone={filter === status ? 'ink' : 'plain'} aria-pressed={filter === status} onClick={() => setFilter(status)}>
            {STATUS_LABELS[status]} <b className="tabular-nums">{countOf(status)}</b>
          </Button>
        ))}
        <div className="flex flex-wrap gap-2 lg:ml-auto">
          <Button aria-pressed={showScore} onClick={() => setShowScore(!showScore)}>{showScore ? 'Tampilkan sisa waktu' : 'Tampilkan nilai'}</Button>
          <Button onClick={() => downloadFile(`nilai-${fileSlug(session.name)}.csv`, resultsCsv(exam, rows, now), 'text/csv;charset=utf-8')}>
            Unduh nilai (CSV)
          </Button>
        </div>
      </div>

      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
        {sorted.map((row) => (
          <ParticipantRow key={row.participant.number} row={row} session={session} now={now} showScore={showScore} onOpen={() => setOpenNumber(row.participant.number)} />
        ))}
        {sorted.length === 0 && (
          <li className="p-8 text-center text-soft">
            {filter ? `Tidak ada peserta dengan status ${STATUS_LABELS[filter].toLowerCase()}.` : 'Belum ada peserta. Bagikan token di atas agar mereka bisa masuk.'}
          </li>
        )}
      </ul>

      {session.simulatedSince !== undefined && (
        <Button className="mt-4" onClick={() => restartSimulation(session)}>Ulangi simulasi dari awal</Button>
      )}

      {open?.attempt && (
        <Dialog title={open.participant.name} onClose={() => setOpenNumber(null)}>
          <AnswerSheet exam={exam} attempt={open.attempt} />
          <p className="mt-4">
            {answeredCount(open.attempt, exam)} dari {allQuestions(exam).length} soal terjawab, {open.attempt.flagged.length} ditandai ragu-ragu,{' '}
            {open.attempt.leaves} kali keluar halaman.
          </p>
          <p className="mt-1 text-sm text-soft">Keluar halaman bisa berarti telepon masuk atau layar terkunci. Tanyakan dulu ke peserta sebelum mengambil tindakan.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {open.attempt.finishedAt === null && (
              <>
                <Button tone="ink" onClick={() => act((a) => ({ ...a, extraMinutes: a.extraMinutes + 5 }))}>Tambah 5 menit</Button>
                <Button tone="danger" onClick={() => act((a) => ({ ...a, finishedAt: Date.now(), away: false }))}>Akhiri ujiannya</Button>
              </>
            )}
            {!isSimulated(session, open.participant.number) && (
              <Button
                tone="danger"
                onClick={() => {
                  deleteAttempt(session.id, open.participant.number);
                  setOpenNumber(null);
                }}
              >
                Hapus jawaban dan ulangi
              </Button>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
