'use client';

import { useState, type ReactNode } from 'react';
import { Button, Dialog } from '@/components/ui';
import { formatClock, STATUS_LABELS, type AttemptStatus } from '@/lib/attempt';
import type { Board, BoardRow } from '@/lib/board';
import { downloadFile, fileSlug } from '@/lib/download';
import { resultsCsv } from '@/lib/results-csv';
import { sessionWindow } from './SessionList';

const STATUS_STYLE: Record<AttemptStatus, string> = {
  absent: 'text-soft',
  ready: 'text-soft',
  working: 'text-good',
  away: 'bg-marker text-ink',
  offline: 'bg-rose text-white',
  finished: 'bg-ink text-white',
};
const STATUS_ORDER = Object.keys(STATUS_LABELS) as AttemptStatus[];
const PLAIN: AttemptStatus[] = ['absent', 'ready', 'working'];

const needsDecision = (row: BoardRow) => row.moveCode !== null || (row.late.length > 0 && row.lateRejected === null);

/** Satu bulatan per soal, seperti lembar jawab komputer yang terisi perlahan. */
export function AnswerSheet({ row }: { row: BoardRow }) {
  return (
    <div className="flex flex-wrap gap-1" aria-hidden="true">
      {[...row.marks].map((mark, i) => (
        <span
          key={i}
          className={`grid size-6 place-items-center rounded-full border-[1.5px] text-xs font-bold transition duration-500 ease-spring ${
            mark === '?' ? 'border-marker bg-marker' : mark === 'x' ? 'border-ink bg-ink text-white' : 'scale-85 border-rose-line text-rose-deep/70'
          } ${row.current === i ? 'ring-2 ring-active ring-offset-1' : ''}`}
        >
          {i + 1}
        </span>
      ))}
    </div>
  );
}

function ParticipantRow({ row, now, showScore, onOpen }: { row: BoardRow; now: number; showScore: boolean; onOpen: () => void }) {
  const { status } = row;
  return (
    <li className={`grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-2.5 lg:grid-cols-[13rem_1fr_8.5rem_5rem_7rem_6rem] ${needsDecision(row) ? 'bg-rose-wash' : ''}`}>
      <div className="min-w-0">
        <p className="truncate font-semibold">{row.name}</p>
        {row.number !== row.name && <p className="text-sm text-soft">{row.number}</p>}
      </div>
      <div className="col-span-2 row-start-2 lg:col-span-1 lg:row-start-auto">
        <AnswerSheet row={row} />
        <p className="sr-only">{status === 'absent' ? 'Belum ada jawaban' : `${row.answered} dari ${row.marks.length} soal terjawab`}</p>
        {row.moveCode && <p className="mt-1.5 text-sm font-semibold text-rose-deep">Minta pindah gawai, kode {row.moveCode}</p>}
        {row.late.length > 0 && (
          <p className="mt-1.5 text-sm font-semibold text-rose-deep">
            {row.late.length} jawaban terkirim terlambat{row.lateRejected !== null && (row.lateRejected ? ', tidak dihitung' : ', dihitung')}
          </p>
        )}
      </div>
      <p className="justify-self-end lg:justify-self-start">
        <span className={`inline-block rounded-md py-0.5 text-sm font-semibold ${PLAIN.includes(status) ? '' : 'px-2'} ${STATUS_STYLE[status]}`}>{STATUS_LABELS[status]}</span>
      </p>
      <p className="font-semibold tabular-nums max-lg:text-sm">
        {showScore ? row.score && `${row.score.percent}%` : row.endsAt !== null && formatClock(row.endsAt - now)}
      </p>
      <p className="text-sm max-lg:hidden">{row.leaves > 0 && `Keluar ${row.leaves} kali`}</p>
      <div className="justify-self-end">
        {status !== 'absent' && <Button onClick={onOpen} className="px-3 text-sm" aria-label={`Kelola ${row.name}`}>Kelola</Button>}
      </div>
    </li>
  );
}

interface BoardProps {
  board: Board;
  now: number;
  /** Pengawas biasa tidak melihat nilai. */
  canSeeScores: boolean;
  /** Tombol dan keterangan di dialog satu peserta. */
  actions: (row: BoardRow, close: () => void) => ReactNode;
  /** Tombol tambahan di sebelah unduhan nilai. */
  tools?: ReactNode;
  /** Pemberitahuan di atas daftar. */
  notice?: ReactNode;
}

export function MonitorBoard({ board, now, canSeeScores, actions, tools, notice }: BoardProps) {
  const [filter, setFilter] = useState<AttemptStatus | null>(null);
  const [showScore, setShowScore] = useState(false);
  const [openNumber, setOpenNumber] = useState<string | null>(null);
  const { rows } = board;

  const countOf = (status: AttemptStatus) => rows.filter((row) => row.status === status).length;
  const visible = filter ? rows.filter((row) => row.status === filter) : rows;
  // Yang menunggu keputusan naik ke atas supaya tidak terlewat.
  const sorted = [...visible].sort((a, b) => Number(needsDecision(b)) - Number(needsDecision(a)));
  const open = rows.find((row) => row.number === openNumber);
  const close = () => setOpenNumber(null);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="text-3xl">{board.name}</h1>
          <p>{board.examTitle}</p>
          <p className="text-sm text-soft">Token berlaku {sessionWindow(board)}</p>
        </div>
        <div className="flex overflow-hidden rounded-xl border border-rose-line bg-white">
          <div className="timing-marks w-2.5" aria-hidden="true" />
          <p className="px-4 py-2">
            <span className="block text-sm text-soft">Token</span>
            <span className="font-display text-4xl leading-none font-extrabold tracking-[0.15em]">{board.token}</span>
          </p>
        </div>
      </div>

      {notice}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Button tone={filter === null ? 'ink' : 'plain'} aria-pressed={filter === null} onClick={() => setFilter(null)}>
          Semua <b className="tabular-nums">{rows.length}</b>
        </Button>
        {STATUS_ORDER.filter((status) => status !== 'ready' || countOf(status) > 0 || filter === status).map((status) => (
          <Button key={status} tone={filter === status ? 'ink' : 'plain'} aria-pressed={filter === status} onClick={() => setFilter(status)}>
            {STATUS_LABELS[status]} <b className="tabular-nums">{countOf(status)}</b>
          </Button>
        ))}
        <div className="flex flex-wrap gap-2 lg:ml-auto">
          {canSeeScores && (
            <>
              <Button aria-pressed={showScore} onClick={() => setShowScore(!showScore)}>{showScore ? 'Tampilkan sisa waktu' : 'Tampilkan nilai'}</Button>
              <Button onClick={() => downloadFile(`nilai-${fileSlug(board.name)}.csv`, resultsCsv(board.sectionTitles, rows), 'text/csv;charset=utf-8')}>
                Unduh nilai (CSV)
              </Button>
            </>
          )}
          {tools}
        </div>
      </div>

      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
        {sorted.map((row) => (
          <ParticipantRow key={row.number} row={row} now={now} showScore={showScore && canSeeScores} onOpen={() => setOpenNumber(row.number)} />
        ))}
        {sorted.length === 0 && (
          <li className="p-8 text-center text-soft">
            {filter ? `Tidak ada peserta dengan status ${STATUS_LABELS[filter].toLowerCase()}.` : 'Belum ada peserta. Bagikan token di atas agar mereka bisa masuk.'}
          </li>
        )}
      </ul>

      {open && open.status !== 'absent' && (
        <Dialog title={open.name} onClose={close}>
          <AnswerSheet row={open} />
          <p className="mt-4">
            {open.answered} dari {board.questionCount} soal terjawab, {open.flagged} ditandai ragu-ragu, {open.leaves} kali keluar halaman.
          </p>
          <p className="mt-1 text-sm text-soft">Keluar halaman bisa berarti telepon masuk atau layar terkunci. Tanyakan dulu ke peserta sebelum mengambil tindakan.</p>
          <div className="mt-5 flex flex-wrap gap-2">{actions(open, close)}</div>
        </Dialog>
      )}
    </>
  );
}
