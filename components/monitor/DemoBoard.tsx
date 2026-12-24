'use client';

import { Button, ButtonLink } from '@/components/ui';
import { useNow } from '@/hooks/useBrowser';
import { boardRow, type Board, type BoardRow } from '@/lib/board';
import { DEMO_TOKENS, VISITOR } from '@/lib/demo/seed';
import { deleteAttempt, isSimulated, restartSimulation, sessionRows, superviseAttempt, type DemoState } from '@/lib/demo/store';
import { allQuestions } from '@/lib/exam';
import type { Attempt, ExamSession } from '@/lib/types';
import { MonitorBoard } from './MonitorBoard';

export function DemoBoard({ state, session }: { state: DemoState; session: ExamSession }) {
  const now = useNow();
  const { exam } = session;
  // Peserta demo naik ke atas supaya pengunjung langsung melihat barisnya sendiri.
  const isVisitor = (row: { participant: { number: string } }) => Number(row.participant.number === VISITOR.number);
  const rows = sessionRows(state, session, now).sort((a, b) => isVisitor(b) - isVisitor(a));
  const visitorJoined = rows.some((row) => row.attempt && !isSimulated(session, row.participant.number));
  const board: Board = {
    ...session,
    examTitle: exam.title,
    sectionTitles: exam.sections.map((s) => s.title),
    questionCount: allQuestions(exam).length,
    rows: rows.map(({ participant, attempt }) => boardRow(exam, participant, attempt, now)),
  };

  function actions({ number }: BoardRow, close: () => void) {
    const attempt = rows.find((row) => row.participant.number === number)?.attempt;
    if (!attempt) return null;
    const act = (change: (attempt: Attempt) => Attempt) => () => {
      superviseAttempt(attempt, change);
      close();
    };
    return (
      <>
        {attempt.finishedAt === null && (
          <>
            <Button tone="ink" onClick={act((a) => ({ ...a, extraMinutes: a.extraMinutes + 5 }))}>Tambah 5 menit</Button>
            <Button tone="danger" onClick={act((a) => ({ ...a, finishedAt: Date.now(), away: false }))}>Akhiri ujiannya</Button>
          </>
        )}
        {!isSimulated(session, number) && (
          <Button
            tone="danger"
            onClick={() => {
              deleteAttempt(session.id, number);
              close();
            }}
          >
            Hapus jawaban dan ulangi
          </Button>
        )}
      </>
    );
  }

  return (
    <>
      <MonitorBoard
        board={board}
        now={now}
        canSeeScores
        actions={actions}
        tools={<ButtonLink href={`/pengawas/${session.id}/analisis`}>Analisis soal</ButtonLink>}
        notice={
          session.token === DEMO_TOKENS.tka &&
          !visitorJoined && (
            <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-rose-wash px-4 py-3">
              Peserta di bawah ini simulasi. Ikut ujiannya di tab lain, lalu lihat barismu bergerak di sini.
              <ButtonLink href={`/peserta?nomor=${VISITOR.number}&token=${session.token}`} target="_blank" tone="primary">Ikut sebagai peserta</ButtonLink>
            </p>
          )
        }
      />
      {session.simulatedSince !== undefined && (
        <Button className="mt-4" onClick={() => restartSimulation(session)}>Ulangi simulasi dari awal</Button>
      )}
    </>
  );
}
