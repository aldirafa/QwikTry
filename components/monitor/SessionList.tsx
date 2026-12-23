'use client';

import { ButtonLink, Loading } from '@/components/ui';
import { useNow } from '@/hooks/useBrowser';
import { useDemo } from '@/hooks/useDemo';
import { sessionPhase } from '@/lib/session';

const time = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const PHASES = { upcoming: 'Belum dibuka', open: 'Token berlaku', closed: 'Token ditutup' };

export function sessionWindow(session: { opensAt: number; closesAt: number }): string {
  return `${time.format(session.opensAt)} sampai ${time.format(session.closesAt)}`;
}

export function SessionList() {
  const state = useDemo();
  const now = useNow();
  if (!state) return <Loading />;
  return (
    <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">
      {state.sessions.map((session) => {
        const phase = sessionPhase(session, now);
        return (
          <li key={session.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
            <div className="min-w-0 flex-1 basis-64">
              <h3 className="text-lg">{session.name}</h3>
              <p>{session.exam.title}</p>
              <p className="text-sm text-soft">{sessionWindow(session)}</p>
            </div>
            <div>
              <p className="font-display text-xl font-extrabold tracking-[0.15em]">{session.token}</p>
              <p className={`text-sm font-semibold ${phase === 'open' ? 'text-good' : 'text-soft'}`}>{PHASES[phase]}</p>
            </div>
            <ButtonLink href={`/pengawas/${session.id}`} tone="ink">Pantau</ButtonLink>
          </li>
        );
      })}
    </ul>
  );
}
