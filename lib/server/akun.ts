/** Akun guru dan pengawas. Siswa tidak punya akun. */
import { randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Rejected } from '@/lib/exam-client';
import { MIN_PASSWORD, ROLE_LABELS, type Account, type CurrentUser, type NewPassword, type Role } from '@/lib/school';
import { createLimiter } from './batas';
import { db } from './db';
import { hash, text } from './ujian';

type Body = Record<string, unknown>;

/** Cukup untuk satu hari sekolah. Komputer ruang guru sering dipakai bergantian. */
export const LOGIN_HOURS = 12;

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await derive(password.normalize(), salt, 32)).toString('hex')}`;
}

async function matches(password: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split(':').map((part) => Buffer.from(part, 'hex'));
  return timingSafeEqual(await derive(password.normalize(), salt, 32), key);
}

/** Tanpa huruf dan angka yang mirip, karena biasanya disalin dari kertas. */
function generatePassword(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const part = () => Array.from({ length: 4 }, () => chars[randomInt(chars.length)]).join('');
  return `${part()}-${part()}-${part()}`;
}

function cleanUsername(value: unknown): string {
  const username = text(value, 40).toLowerCase();
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw new Rejected(400, 'Username minimal 3 karakter: huruf, angka, titik, atau strip, tanpa spasi.');
  return username;
}

function cleanPassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < MIN_PASSWORD) throw new Rejected(400, `Kata sandi minimal ${MIN_PASSWORD} karakter.`);
  if (value.length > 200) throw new Rejected(400, 'Kata sandi terlalu panjang.');
  return value;
}

function cleanName(value: unknown): string {
  const name = text(value);
  if (!name) throw new Rejected(400, 'Isi namanya dulu.');
  return name;
}

function cleanRole(value: unknown): Role {
  if (typeof value !== 'string' || !Object.hasOwn(ROLE_LABELS, value)) throw new Rejected(400, 'Peran tidak dikenali.');
  return value as Role;
}

interface UserRow {
  id: string;
  username: string;
  name: string;
  role: Role;
  password_hash: string;
  must_change: boolean;
}

const toCurrent = (row: UserRow): CurrentUser => ({ id: row.id, username: row.username, name: row.name, role: row.role, mustChange: row.must_change });

export async function hasUsers(): Promise<boolean> {
  const sql = await db();
  const [{ any }] = await sql<{ any: boolean }[]>`select exists (select 1 from users) as any`;
  return any;
}

async function createLogin(userId: string): Promise<string> {
  const sql = await db();
  const token = randomBytes(32).toString('hex');
  await sql`delete from logins where expires_at < now()`;
  await sql`insert into logins (token_hash, user_id, expires_at) values (${hash(token)}, ${userId}, now() + ${`${LOGIN_HOURS} hours`}::interval)`;
  return token;
}

// Dua batas: satu untuk penebak dari satu tempat, satu lagi untuk penebak yang berpindah alamat.
const perPlace = createLimiter(8, 5 * 60_000);
const perAccount = createLimiter(100, 60 * 60_000);
let decoy: Promise<string> | undefined;

export async function login({ username, password }: Body, ip: string): Promise<string> {
  const name = text(username, 40).toLowerCase();
  const place = `${name} ${ip}`;
  perPlace.check(place);
  perAccount.check(name);
  const sql = await db();
  const [user] = await sql<UserRow[]>`select * from users where username = ${name} and active`;
  // Akun yang tidak ada tetap dihitung selama akun yang ada, supaya daftar username tidak bisa ditebak dari waktunya.
  const stored = user?.password_hash ?? (await (decoy ??= hashPassword(randomBytes(8).toString('hex'))));
  const valid = await matches(typeof password === 'string' ? password.slice(0, 200) : '', stored);
  if (!user || !valid) {
    perPlace.fail(place);
    perAccount.fail(name);
    throw new Rejected(401, 'Username atau kata sandi salah.');
  }
  perPlace.clear(place);
  return createLogin(user.id);
}

const setupTries = createLimiter(20, 60 * 60_000);

/** Akun pertama. Dilindungi kode dari pemasangan, supaya tidak didahului orang lain. */
export async function setup({ code, name, username, password }: Body): Promise<string> {
  const expected = process.env.KODE_PEMASANGAN;
  if (!expected) throw new Rejected(403, 'KODE_PEMASANGAN belum diatur di server.');
  setupTries.check('kode');
  if (hash(text(code)) !== hash(expected)) {
    setupTries.fail('kode');
    throw new Rejected(403, 'Kode pemasangan salah.');
  }
  const values = { username: cleanUsername(username), name: cleanName(name), role: 'admin', password_hash: await hashPassword(cleanPassword(password)), must_change: false };
  const sql = await db();
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(7199255)`;
    const [{ any }] = await tx<{ any: boolean }[]>`select exists (select 1 from users) as any`;
    if (any) throw new Rejected(409, 'Akun admin sudah ada. Masuk seperti biasa.');
    const [{ id }] = await tx<{ id: string }[]>`insert into users ${tx(values)} returning id`;
    return id;
  }).then(createLogin);
}

export async function userOf(token: string | undefined): Promise<CurrentUser | null> {
  if (!token) return null;
  const sql = await db();
  const [user] = await sql<UserRow[]>`
    select u.* from logins l join users u on u.id = l.user_id
    where l.token_hash = ${hash(token)} and l.expires_at > now() and u.active`;
  return user ? toCurrent(user) : null;
}

export async function logout(token: string | undefined): Promise<void> {
  const sql = await db();
  if (token) await sql`delete from logins where token_hash = ${hash(token)}`;
}

/** Semua perangkat lain keluar. Yang sedang dipakai tetap masuk. */
export async function changePassword(user: CurrentUser, { old, password }: Body, token: string): Promise<void> {
  const sql = await db();
  perPlace.check(user.id);
  const [{ password_hash }] = await sql<UserRow[]>`select * from users where id = ${user.id}`;
  if (!(await matches(typeof old === 'string' ? old.slice(0, 200) : '', password_hash))) {
    perPlace.fail(user.id);
    throw new Rejected(403, 'Kata sandi sekarang salah.');
  }
  if (old === password) throw new Rejected(400, 'Kata sandi baru harus berbeda dari yang lama.');
  await sql`update users set password_hash = ${await hashPassword(cleanPassword(password))}, must_change = false where id = ${user.id}`;
  await sql`delete from logins where user_id = ${user.id} and token_hash <> ${hash(token)}`;
}

export async function listAccounts(): Promise<Account[]> {
  const sql = await db();
  return sql<Account[]>`select id, username, name, role, active from users order by active desc, name`;
}

export async function createAccount({ username, name, role }: Body): Promise<NewPassword> {
  const values = { username: cleanUsername(username), name: cleanName(name), role: cleanRole(role) };
  const password = generatePassword();
  const sql = await db();
  const rows = await sql`insert into users ${sql({ ...values, password_hash: await hashPassword(password) })} on conflict (username) do nothing returning id`;
  if (rows.length === 0) throw new Rejected(409, `Username ${values.username} sudah dipakai.`);
  return { username: values.username, password };
}

export async function updateAccount(me: CurrentUser, { id, name, role, active }: Body): Promise<void> {
  // Admin tidak bisa mengunci dirinya sendiri, jadi selalu ada minimal satu admin aktif.
  if (id === me.id) throw new Rejected(400, 'Akunmu sendiri hanya bisa diubah oleh admin lain.');
  const sql = await db();
  await sql`update users set ${sql({ name: cleanName(name), role: cleanRole(role), active: active === true })} where id = ${uuid(id)}`;
  if (active !== true) await sql`delete from logins where user_id = ${uuid(id)}`;
}

export async function resetPassword(where: { id?: unknown; username?: string }): Promise<NewPassword> {
  const sql = await db();
  const password = generatePassword();
  const match = where.username === undefined ? sql`id = ${uuid(where.id)}` : sql`username = ${where.username.toLowerCase()}`;
  const [user] = await sql<UserRow[]>`update users set password_hash = ${await hashPassword(password)}, must_change = true, active = true where ${match} returning *`;
  if (!user) throw new Rejected(404, 'Akun tidak ditemukan.');
  await sql`delete from logins where user_id = ${user.id}`;
  perAccount.clear(user.username);
  return { username: user.username, password };
}

export function uuid(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f-]{36}$/.test(value)) throw new Rejected(404, 'Data tidak ditemukan.');
  return value;
}
