'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';
import { startAttempt } from '@/lib/attempt';
import { createAttempt, findAttempt, getState, isSimulated } from '@/lib/demo/store';
import { allQuestions, totalMinutes } from '@/lib/exam';
import type { Seat } from '@/lib/exam-client';
import { findSeat } from '@/lib/session';
import { JoinForm } from './JoinForm';

const EXAMPLES = [
  ['TKA', '26-025', 'MELATI'],
  ['SNBT', '26-025', 'KUNCUP'],
  ['Kuis singkat', 'Peserta Demo', 'CENDOL'],
];

function seatOf(token: string, number: string) {
  const state = getState();
  const found = findSeat(state.sessions, token, number, Date.now());
  if (!found.ok) throw new Error(found.reason);
  const { session, participant } = found;
  if (isSimulated(session, participant.number)) throw new Error('Nomor ini sedang dipakai peserta simulasi. Di demo ini, pakai nomor 26-025.');
  return { session, participant, resuming: Boolean(findAttempt(state, session.id, participant.number)) };
}

async function check(token: string, number: string): Promise<Seat> {
  const { session, participant, resuming } = seatOf(token, number);
  return {
    participant,
    resuming,
    sessionName: session.name,
    examTitle: session.exam.title,
    questionCount: allQuestions(session.exam).length,
    minutes: totalMinutes(session.exam),
    hasRoster: session.roster.length > 0,
  };
}

export function DemoJoin({ initialNumber, initialToken }: { initialNumber: string; initialToken: string }) {
  const router = useRouter();

  async function begin(token: string, number: string) {
    const { session, participant, resuming } = seatOf(token, number);
    if (!resuming) createAttempt(startAttempt(session, participant, Date.now(), Math.floor(Math.random() * 2 ** 31)));
    router.push(`/peserta/${session.id}/${encodeURIComponent(participant.number)}`);
  }

  return (
    <JoinForm
      initialNumber={initialNumber}
      initialToken={initialToken}
      check={check}
      begin={begin}
      extra={(fill) => (
        <div className="border-t border-line pt-4 text-sm text-soft">
          <p>Mau coba? Pilih salah satu ujian demo:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {EXAMPLES.map(([label, number, token]) => (
              <Button key={label} className="px-3 text-sm" onClick={() => fill(number, token)}>{label}</Button>
            ))}
          </div>
        </div>
      )}
    />
  );
}
