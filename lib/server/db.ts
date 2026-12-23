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
  `create table users (
    id uuid primary key default gen_random_uuid(),
    username text not null unique,
    name text not null,
    role text not null check (role in ('admin', 'guru', 'pengawas')),
    password_hash text not null,
    must_change boolean not null default true,
    active boolean not null default true,
    created_at timestamptz not null default now()
  );
  create table logins (
    token_hash text primary key,
    user_id uuid not null references users on delete cascade,
    expires_at timestamptz not null
  );
  create table exams (
    id text primary key,
    owner_id uuid not null references users,
    data jsonb not null,
    summary jsonb not null,
    rev int not null default 1,
    updated_at timestamptz not null default now()
  );
  create table exam_shares (
    exam_id text not null references exams on delete cascade,
    user_id uuid not null references users on delete cascade,
    primary key (exam_id, user_id)
  );
  create table classes (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    roster jsonb not null,
    used_at timestamptz not null default now()
  );
  create table settings (key text primary key, value jsonb not null);
  alter table sessions add created_by uuid references users;
  alter table sessions add exam_title text not null default '';
  update sessions set exam_title = exam->>'title';
  create index on sessions (closes_at);
  create table session_supervisors (
    session_id text not null references sessions on delete cascade,
    user_id uuid not null references users on delete cascade,
    primary key (session_id, user_id)
  );
  alter table attempts add round int not null default 0;
  alter table attempts add late_rejected boolean;
  alter table attempts add move_hash text;`,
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
