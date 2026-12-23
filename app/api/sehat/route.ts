import { db, hasDatabase } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

/** Dipakai Docker untuk memastikan server dan databasenya hidup. */
export async function GET() {
  try {
    if (hasDatabase()) {
      const sql = await db();
      await sql`select 1`;
    }
    return Response.json({ ok: true });
  } catch (cause) {
    console.error(cause);
    return Response.json({ ok: false }, { status: 503 });
  }
}
