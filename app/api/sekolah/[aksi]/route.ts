import { cookies } from 'next/headers';
import { Rejected } from '@/lib/exam-client';
import type { CurrentUser } from '@/lib/school';
import { changePassword, createAccount, listAccounts, login, LOGIN_HOURS, logout, resetPassword, setup, updateAccount, userOf } from '@/lib/server/akun';
import { hasDatabase } from '@/lib/server/db';
import { clientIp, readBody, refuse, reply } from '@/lib/server/http';
import {
  actOnParticipant, adminOnly, deleteClass, deleteExam, deleteSession, getAnalysis, getBoard, getExam, getSettings, listClasses, listExams, listSessions, listStaff, openSession, pickFromBank,
  saveClass, saveExam, saveSettings, searchQuestions, shareExam, updateSession,
} from '@/lib/server/sekolah';
import { LOGIN_COOKIE } from '@/lib/server/tamu';

type Body = Record<string, unknown>;

const asAdmin = (run: (user: CurrentUser, body: Body) => Promise<unknown>) => (user: CurrentUser, body: Body) => {
  adminOnly(user);
  return run(user, body);
};

const ACTIONS = new Map<string, (user: CurrentUser, body: Body) => Promise<unknown>>(
  Object.entries({
    'staf-daftar': listStaff,
    'ujian-daftar': listExams,
    'ujian-ambil': getExam,
    'ujian-simpan': saveExam,
    'ujian-hapus': deleteExam,
    'ujian-bagi': shareExam,
    'bank-cari': searchQuestions,
    'bank-ambil': pickFromBank,
    'kelas-daftar': listClasses,
    'kelas-simpan': saveClass,
    'kelas-hapus': deleteClass,
    'sesi-daftar': listSessions,
    'sesi-buka': openSession,
    'sesi-papan': getBoard,
    'sesi-analisis': getAnalysis,
    'sesi-atur': updateSession,
    'sesi-hapus': deleteSession,
    'peserta-tindak': actOnParticipant,
    'atur-ambil': getSettings,
    'atur-simpan': saveSettings,
    'akun-daftar': asAdmin(listAccounts),
    'akun-buat': asAdmin((_, body) => createAccount(body)),
    'akun-ubah': asAdmin(updateAccount),
    'akun-reset': asAdmin((_, { id }) => resetPassword({ id })),
  }),
);

/** Ujian bisa memuat puluhan gambar yang sudah diperkecil. */
const MAX_BODY = 25_000_000;

export async function POST(request: Request, { params }: RouteContext<'/api/sekolah/[aksi]'>) {
  if (!hasDatabase()) return refuse(503, 'Situs ini hanya demo.');
  const { aksi } = await params;
  return reply(async () => {
    const jar = await cookies();
    const token = jar.get(LOGIN_COOKIE)?.value;
    const remember = (value: string) =>
      jar.set(LOGIN_COOKIE, value, {
        httpOnly: true,
        sameSite: 'lax',
        secure: request.headers.get('x-forwarded-proto') === 'https',
        maxAge: LOGIN_HOURS * 3600,
        path: '/',
      });

    if (aksi === 'masuk' || aksi === 'siapkan') {
      const body = await readBody(request, 10_000);
      remember(aksi === 'masuk' ? await login(body, clientIp(request)) : await setup(body));
      return {};
    }

    const user = await userOf(token);
    if (!user) throw new Rejected(401, 'Kamu perlu masuk lagi.');
    if (aksi === 'keluar') {
      await logout(token);
      jar.delete(LOGIN_COOKIE);
      return {};
    }
    if (aksi === 'ganti-sandi') return changePassword(user, await readBody(request, 10_000), token!);
    if (user.mustChange) throw new Rejected(403, 'Ganti kata sandimu dulu.');
    const action = ACTIONS.get(aksi);
    if (!action) throw new Rejected(404, 'Alamat tidak ditemukan.');
    return action(user, await readBody(request, MAX_BODY));
  });
}
