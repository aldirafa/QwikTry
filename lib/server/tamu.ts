import { cookies } from 'next/headers';
import type { CurrentUser } from '@/lib/school';
import { userOf } from './akun';

export const LOGIN_COOKIE = 'qwiktry-login';

/** Guru atau pengawas yang sedang membuka halaman ini. */
export async function currentUser(): Promise<CurrentUser | null> {
  return userOf((await cookies()).get(LOGIN_COOKIE)?.value);
}
