import { NextResponse, type NextRequest } from 'next/server';

/** Alamat di demo dan padanannya di versi sekolah. */
const TO_SCHOOL: [string, string][] = [['/admin', '/sekolah'], ['/pengawas', '/sekolah'], ['/peserta', '/ujian']];
const SCHOOL_ONLY = ['/sekolah', '/masuk'];

const inside = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

/** Satu kode untuk dua mode. Dengan database: versi sekolah. Tanpa database: demo. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const go = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    return NextResponse.redirect(url);
  };
  if (process.env.DATABASE_URL) {
    if (pathname === '/') return go('/ujian');
    const target = TO_SCHOOL.find(([demo]) => inside(pathname, demo));
    if (target) return go(target[1]);
  } else {
    if (SCHOOL_ONLY.some((path) => inside(pathname, path))) return go('/');
    if (pathname === '/ujian') return go('/peserta');
  }
}

export const config = {
  matcher: ['/', '/admin/:path*', '/pengawas/:path*', '/peserta/:path*', '/sekolah/:path*', '/masuk', '/ujian'],
};
