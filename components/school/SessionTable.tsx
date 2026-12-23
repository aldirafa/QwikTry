'use client';

import { PHASES, sessionWindow } from '@/components/monitor/SessionList';
import { ButtonLink, Loading } from '@/components/ui';
import { useNow } from '@/hooks/useBrowser';
import { useSchool } from '@/hooks/useSchool';
import type { SessionItem } from '@/lib/school';
import { sessionPhase } from '@/lib/session';
import { useUser } from './SchoolShell';

const date = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
/** Mulai mengingatkan sebulan sebelum datanya dihapus. */
const WARN_BEFORE = 30 * 86_400_000;

export function SessionTable() {
  const user = useUser();
  const now = useNow();
  const { data, error } = useSchool<SessionItem[]>('sesi-daftar', undefined, 30_000);
  if (!data) return error ? <p role="alert" className="mt-4 font-semibold text-rose-deep">{error}</p> : <Loading />;
  return (
    <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">
      {data.map((session) => {
        const phase = sessionPhase(session, now);
        return (
          <li key={session.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
            <div className="min-w-0 flex-1 basis-64">
              <h3 className="text-lg">{session.name}</h3>
              <p>{session.examTitle}{session.owner && session.owner !== user.name && `, dibuat ${session.owner}`}</p>
              <p className="text-sm text-soft">{sessionWindow(session)}</p>
              {session.deletesAt - now < WARN_BEFORE && (
                <p className="text-sm font-semibold text-rose-deep">Dihapus otomatis {date.format(session.deletesAt)}. Unduh nilainya sebelum itu.</p>
              )}
            </div>
            <div>
              <p className="font-display text-xl font-extrabold tracking-[0.15em]">{session.token}</p>
              <p className={`text-sm font-semibold ${phase === 'open' ? 'text-good' : 'text-soft'}`}>{PHASES[phase]}</p>
            </div>
            <ButtonLink href={`/sekolah/sesi/${session.id}`} tone="ink">Pantau</ButtonLink>
          </li>
        );
      })}
      {data.length === 0 && (
        <li className="p-8 text-center text-soft">
          {user.role === 'pengawas' ? 'Belum ada sesi untukmu. Minta guru menambahkanmu sebagai pengawas.' : 'Belum ada sesi. Pilih Buka sesi di salah satu ujian.'}
        </li>
      )}
    </ul>
  );
}
