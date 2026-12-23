import { Rejected } from '@/lib/exam-client';
import { hasDatabase } from '@/lib/server/db';
import { hasil, kirim, masuk, mulai, siapkan } from '@/lib/server/ujian';

const ACTIONS = new Map<string, (body: Record<string, unknown>) => Promise<unknown>>(Object.entries({ masuk, siapkan, mulai, kirim, hasil }));
/** Cukup untuk ratusan jawaban. Gambar tidak pernah dikirim dari gawai peserta. */
const MAX_BODY = 256_000;

const refuse = (status: number, reason: string) => Response.json({ reason }, { status });

async function readBody(request: Request): Promise<Record<string, unknown>> {
  if (Number(request.headers.get('content-length')) > MAX_BODY) throw new Rejected(413, 'Kiriman terlalu besar.');
  const raw = await request.text();
  if (raw.length > MAX_BODY) throw new Rejected(413, 'Kiriman terlalu besar.');
  try {
    const body: unknown = JSON.parse(raw);
    if (typeof body === 'object' && body !== null && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {}
  throw new Rejected(400, 'Kiriman tidak dikenali.');
}

export async function POST(request: Request, { params }: RouteContext<'/api/ujian/[aksi]'>) {
  if (!hasDatabase()) return refuse(503, 'Situs ini hanya demo. Ujian sekolah memakai alamat dari gurumu.');
  const action = ACTIONS.get((await params).aksi);
  if (!action) return refuse(404, 'Alamat tidak ditemukan.');
  try {
    return Response.json(await action(await readBody(request)), { headers: { 'Cache-Control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof Rejected) return refuse(cause.status, cause.message);
    console.error(cause);
    return refuse(500, 'Server sedang bermasalah. Coba lagi sebentar.');
  }
}
