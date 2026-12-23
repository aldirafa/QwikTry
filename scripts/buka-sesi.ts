/**
 * Buka sesi langsung ke database, sebelum halaman guru tersedia.
 *
 *   DATABASE_URL=... bun scripts/buka-sesi.ts ujian.qwiktry.json [peserta.csv]
 *
 * Tanpa berkas peserta, siapa pun yang punya token bisa masuk dengan namanya sendiri.
 */
import { examProblems, newId } from '@/lib/exam';
import { parseExamFile } from '@/lib/exam-file';
import { createSession } from '@/lib/server/ujian';
import { createToken, parseRoster } from '@/lib/session';

const [examPath, rosterPath] = process.argv.slice(2);
if (!examPath || !process.env.DATABASE_URL) {
  console.error('Pakai: DATABASE_URL=... bun scripts/buka-sesi.ts ujian.qwiktry.json [peserta.csv]');
  process.exit(1);
}
const exam = parseExamFile(await Bun.file(examPath).text());
const problems = examProblems(exam);
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
const { roster } = parseRoster(rosterPath ? await Bun.file(rosterPath).text() : '');
const now = Date.now();
const token = createToken();
await createSession({ id: newId(), exam, name: 'Sesi percobaan', token, opensAt: now, closesAt: now + 8 * 3_600_000, roster });
console.log(token);
process.exit(0);
