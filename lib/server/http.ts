import { Rejected } from '@/lib/exam-client';

export const refuse = (status: number, reason: string) => Response.json({ reason }, { status });

export async function readBody(request: Request, max: number): Promise<Record<string, unknown>> {
  // Halaman di situs lain tidak bisa mengirim JSON tanpa izin, jadi ini juga menahan permintaan palsu.
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new Rejected(415, 'Kiriman tidak dikenali.');
  if (Number(request.headers.get('content-length')) > max) throw new Rejected(413, 'Kiriman terlalu besar.');
  const raw = await request.text();
  if (raw.length > max) throw new Rejected(413, 'Kiriman terlalu besar.');
  try {
    const body: unknown = JSON.parse(raw);
    if (typeof body === 'object' && body !== null && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {}
  throw new Rejected(400, 'Kiriman tidak dikenali.');
}

/** Alamat pengirim menurut Caddy, yang selalu menulisnya di urutan terakhir. */
export const clientIp = (request: Request) => request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'lokal';

export async function reply(work: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json((await work()) ?? {}, { headers: { 'Cache-Control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof Rejected) return refuse(cause.status, cause.message);
    console.error(cause);
    return refuse(500, 'Server sedang bermasalah. Coba lagi sebentar.');
  }
}
