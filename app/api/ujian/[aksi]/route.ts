import { Rejected } from '@/lib/exam-client';
import { createLimiter } from '@/lib/server/batas';
import { hasDatabase } from '@/lib/server/db';
import { clientIp, readBody, refuse, reply } from '@/lib/server/http';
import { hasil, kirim, masuk, mulai, pindah, siapkan } from '@/lib/server/ujian';

const ACTIONS = new Map<string, (body: Record<string, unknown>) => Promise<unknown>>(Object.entries({ masuk, siapkan, mulai, kirim, hasil, pindah }));
/** Cukup untuk ratusan jawaban. Gambar tidak pernah dikirim dari gawai peserta. */
const MAX_BODY = 256_000;
/** Token punya sekitar satu miliar kemungkinan, jadi batas selonggar ini tetap mustahil ditebak. */
const wrongTokens = createLimiter(200, 5 * 60_000);

export async function POST(request: Request, { params }: RouteContext<'/api/ujian/[aksi]'>) {
  if (!hasDatabase()) return refuse(503, 'Situs ini hanya demo. Ujian sekolah memakai alamat dari gurumu.');
  const { aksi } = await params;
  const action = ACTIONS.get(aksi);
  if (!action) return refuse(404, 'Alamat tidak ditemukan.');
  return reply(async () => {
    const guessable = aksi === 'masuk' || aksi === 'siapkan' || aksi === 'pindah';
    const ip = clientIp(request);
    if (guessable) wrongTokens.check(ip);
    try {
      return await action(await readBody(request, MAX_BODY));
    } catch (cause) {
      if (guessable && cause instanceof Rejected && cause.status === 404) wrongTokens.fail(ip);
      throw cause;
    }
  });
}
