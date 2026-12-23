import postgres from 'postgres';

/** Ditambah di belakang saja. Yang sudah terbit tidak boleh diubah, karena sudah berjalan di server sekolah. */
const MIGRATIONS = [
  `create table sessions (
    id text primary key,
    token text not null,
    name text not null,
    exam jsonb not null,
    roster jsonb not null default '[]',
    opens_at timestamptz not null,
    closes_at timestamptz not null,
    created_at timestamptz not null default now()
  );
  create index on sessions (token);
  create table attempts (
    id uuid primary key default gen_random_uuid(),
    session_id text not null references sessions on delete cascade,
    number text not null,
    number_key text not null,
    name text not null,
    device_hash text not null unique,
    progress jsonb,
    extra jsonb not null default '[]',
    last_seen_at timestamptz not null default now(),
    created_at timestamptz not null default now(),
    unique (session_id, number_key)
  );`,
];

async function connect(url: string) {
  const sql = postgres(url, { max: 10, onnotice: () => {} });
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(7199254)`;
    await tx`create table if not exists migrations (version int primary key, applied_at timestamptz not null default now())`;
    const [{ version }] = await tx<{ version: number }[]>`select coalesce(max(version), 0)::int as version from migrations`;
    for (let i = version; i < MIGRATIONS.length; i++) {
      await tx.unsafe(MIGRATIONS[i]);
      await tx`insert into migrations (version) values (${i + 1})`;
    }
  });
  return sql;
}

let connection: ReturnType<typeof connect> | null = null;

/** Tanpa DATABASE_URL, QwikTry berjalan sebagai demo. */
export const hasDatabase = () => Boolean(process.env.DATABASE_URL);

export function db() {
  // Jika gagal tersambung, permintaan berikutnya mencoba lagi dari awal.
  return (connection ??= connect(process.env.DATABASE_URL!).catch((cause) => {
    connection = null;
    throw cause;
  }));
}
