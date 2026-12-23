const HOUR = 3_600_000;

export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !process.env.DATABASE_URL) return;
  const { deleteExpired } = await import('@/lib/server/sekolah');
  const clean = () => deleteExpired().then((count) => count > 0 && console.log(`${count} sesi lama dihapus`), console.error);
  void clean();
  setInterval(clean, HOUR).unref();
}
