/**
 * Syarat selesai tahap 2: satu kelas mengerjakan ujian di browser sungguhan, lalu internetnya diputus.
 *
 *   DATABASE_URL=... bun run start -p 3100
 *   DATABASE_URL=... node scripts/uji-putus.mjs ujian.qwiktry.json [peserta=40] [detikPutus=120]
 *
 * Butuh Playwright, yang sengaja tidak masuk dependency. Peserta tersambung lewat perantara
 * di porta 3200 yang bisa diputus, jadi browser mengalaminya seperti Wi-Fi yang mati.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import postgres from 'postgres';

const { chromium } = createRequire(import.meta.url)('playwright');
const [examPath, peserta = '40', putus = '120'] = process.argv.slice(2);
const COUNT = Number(peserta);
const OUTAGE = Number(putus) * 1000;
const PORT = 3200;
const started = Date.now();
const log = (...parts) => console.log(`${String(Math.round((Date.now() - started) / 1000)).padStart(4)}s`, ...parts);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** 'jalan', 'gantung' (Wi-Fi tersambung tanpa internet), atau 'tolak' (sinyal hilang). */
let network = 'jalan';
const sockets = new Set();
net
  .createServer((client) => {
    sockets.add(client);
    client.on('close', () => sockets.delete(client)).on('error', () => {});
    if (network === 'tolak') return client.destroy();
    if (network === 'gantung') return;
    const server = net.connect(3100, '127.0.0.1');
    server.on('error', () => client.destroy()).on('close', () => client.destroy());
    client.on('close', () => server.destroy());
    client.pipe(server).pipe(client);
  })
  .listen(PORT);
function setNetwork(mode) {
  network = mode;
  sockets.forEach((socket) => socket.destroy());
  log('jaringan:', mode);
}

const rosterPath = join(tmpdir(), `peserta-${process.pid}.csv`);
writeFileSync(rosterPath, Array.from({ length: COUNT }, (_, i) => `U-${i + 1}, Peserta ${i + 1}`).join('\n'));
const token = execFileSync('bun', ['scripts/buka-sesi.ts', examPath, rosterPath]).toString().trim();
log('token', token);

const browser = await chromium.launch();
const errors = [];

async function answer(page, pick) {
  const pane = page.locator('[role=group][aria-label^="Soal nomor"]');
  const field = pane.locator('input[aria-label=Jawaban]');
  if (await field.count()) return field.fill(String(pick * 7));
  const rows = pane.locator('fieldset');
  const rowCount = await rows.count();
  for (let i = 0; i < rowCount; i++) await rows.nth(i).locator('label').nth((pick + i) % 2).click();
  if (rowCount === 0) await pane.locator('label').nth(pick % (await pane.locator('label').count())).click();
}
const next = (page) => page.locator('footer button').last().click();
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('qwiktry-ujian-v1')));

async function join_(i) {
  await sleep(i * 250);
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.setDefaultTimeout(60_000);
  page.on('pageerror', (error) => errors.push(`${i}: ${error.message}`));
  await page.goto(`http://localhost:${PORT}/ujian`);
  const inputs = page.locator('form input');
  await inputs.nth(0).fill(`U-${i + 1}`);
  await inputs.nth(1).fill(token);
  await page.click('text=Periksa data');
  await page.click('text=Mulai mengerjakan');
  await page.waitForSelector('[role=timer]');
  return page;
}

async function answerNext(page, i, from, to, total) {
  for (let n = from; n < to; n++) {
    await answer(page, i + n);
    if (n < total - 1) await next(page);
    await sleep(300 + Math.random() * 1500);
  }
}

async function finish(page) {
  await next(page);
  await page.click('text=Saya sudah memeriksa');
  await page.locator('dialog button', { hasText: 'Selesaikan ujian' }).click();
}

const pages = await Promise.all(Array.from({ length: COUNT }, (_, i) => join_(i)));
log(`${pages.length} peserta masuk`);
const sql = postgres(process.env.DATABASE_URL);
const [{ exam }] = await sql`select exam from sessions where token = ${token}`;
const total = exam.sections.flatMap((s) => s.questions).length;
const half = Math.floor(total / 2);

await Promise.all(pages.map((page, i) => answerNext(page, i, 0, half, total)));
log(`setengah soal terjawab`);

setNetwork('gantung');
const cut = Date.now();
await sleep(1000);
await Promise.all(pages.map((page, i) => answerNext(page, i, half, total, total)));
log('sisa soal dijawab tanpa internet');

const reloaded = pages.filter((_, i) => i % 4 === 0);
const reloads = await Promise.all(reloaded.map((page) => page.reload().then(() => page.waitForSelector('[role=timer]', { timeout: 30_000 })).then(() => true, () => false)));
log(`dimuat ulang tanpa internet: ${reloads.filter(Boolean).length} dari ${reloads.length} terbuka lagi`);
await pages[0].screenshot({ path: join(tmpdir(), 'uji-putus-soal.png') });

const early = pages.filter((_, i) => i % 8 === 1);
await Promise.all(early.map(finish));
await sleep(500);
log(`selesai tanpa internet: ${early.length}, menunggu kirim: ${(await Promise.all(early.map((p) => p.locator('text=belum terkirim').count()))).filter(Boolean).length}`);
await early[0].screenshot({ path: join(tmpdir(), 'uji-putus-selesai.png') });

const [{ before }] = await sql`
  select coalesce(sum((select count(*) from jsonb_object_keys(progress->'answers'))), 0)::int as before
  from attempts a join sessions s on s.id = a.session_id where s.token = ${token}`;
log(`jawaban di server selama putus: ${before} dari ${COUNT * total}`);

await sleep(Math.max(0, OUTAGE / 2 - (Date.now() - cut)));
setNetwork('tolak');
await sleep(Math.max(0, OUTAGE - (Date.now() - cut)));
setNetwork('jalan');
const back = Date.now();
await Promise.all(pages.map((page) => page.waitForFunction(() => {
  const s = JSON.parse(localStorage.getItem('qwiktry-ujian-v1'));
  return s.acked >= s.rev;
}, null, { polling: 250, timeout: 60_000 })));
log(`semua tersusul dalam ${((Date.now() - back) / 1000).toFixed(1)} detik`);

await Promise.all(pages.filter((page) => !early.includes(page)).map(async (page) => {
  while ((await page.locator('footer button').last().innerText()).trim() !== 'Selesai') await next(page);
  await finish(page);
}));
await Promise.all(pages.map((page) => page.waitForSelector('text=poin')));
await early[0].screenshot({ path: join(tmpdir(), 'uji-putus-nilai.png') });

const rows = await sql`select number, progress from attempts a join sessions s on s.id = a.session_id where s.token = ${token}`;
let lost = 0;
for (const [i, page] of pages.entries()) {
  const device = (await saved(page)).attempt.answers;
  const server = rows.find((row) => row.number === `U-${i + 1}`)?.progress;
  for (const q of exam.sections.flatMap((s) => s.questions)) {
    const sorted = (value) => JSON.stringify(Array.isArray(value) ? value.toSorted() : value && typeof value === 'object' ? Object.entries(value).sort() : value);
    if (device[q.id] === undefined || sorted(device[q.id]) !== sorted(server?.answers[q.id])) lost++;
  }
}
const finished = rows.filter((row) => row.progress.finishedAt !== null).length;
const late = rows.reduce((sum, row) => sum + Object.keys(row.progress.late).length, 0);
log(`selesai ${finished}/${COUNT}, jawaban hilang ${lost}/${COUNT * total}, ditandai terlambat ${late}, error halaman ${errors.length}`);
errors.slice(0, 5).forEach((error) => console.log(error));

await browser.close();
await sql`delete from sessions where token = ${token}`;
const passed = finished === COUNT && lost === 0 && errors.length === 0 && reloads.every(Boolean);
console.log(passed ? 'LULUS' : 'GAGAL');
process.exit(passed ? 0 : 1);
