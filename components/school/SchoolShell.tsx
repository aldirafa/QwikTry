'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, use, type ReactNode } from 'react';
import { Shell } from '@/components/ui';
import { callSchool } from '@/lib/school-api';
import type { CurrentUser, Settings } from '@/lib/school';
import { PasswordForm } from './PasswordForm';

const UserContext = createContext<CurrentUser | null>(null);

const AiContext = createContext(false);

/** Apakah sekolah mengizinkan guru memakai AI. */
export const useAiAllowed = () => use(AiContext);

export function useUser(): CurrentUser {
  return use(UserContext)!;
}

export function SchoolShell({ user, settings, children }: { user: CurrentUser; settings: Settings; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const pages = [
    { href: '/sekolah', label: user.role === 'pengawas' ? 'Sesi' : 'Ujian' },
    ...(user.role === 'pengawas' ? [] : [{ href: '/sekolah/kelas', label: 'Kelas' }]),
    ...(user.role === 'admin' ? [{ href: '/sekolah/akun', label: 'Akun dan data' }] : []),
  ];
  const active = pages.findLast(({ href }) => path.startsWith(href))?.href;
  async function leave() {
    await callSchool('keluar').catch(() => {});
    router.replace('/masuk');
    router.refresh();
  }
  const linkClass = 'inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:text-ink hover:underline';
  return (
    <UserContext value={user}>
      <Shell
        links={user.mustChange ? [] : pages.map((page) => ({ ...page, active: page.href === active && path !== '/sekolah/sandi' }))}
        aside={
          <div className="flex items-center gap-4">
            {settings.schoolName && <span className="hidden lg:block">{settings.schoolName}</span>}
            <Link href="/sekolah/sandi" className={`${linkClass} max-w-40 truncate`} title="Ganti kata sandi">{user.name}</Link>
            <button type="button" onClick={leave} className={linkClass}>Keluar</button>
          </div>
        }
      >
        {user.mustChange ? <PasswordForm first /> : <AiContext value={settings.aiAllowed}>{children}</AiContext>}
      </Shell>
    </UserContext>
  );
}
