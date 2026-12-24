import { STATUS_LABELS } from './attempt';
import type { BoardRow } from './board';

/** Kutip nilai, dan cegah nama seperti "=RUMUS()" dijalankan Excel. */
function cell(value: string | number): string {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function lateNote({ late, lateRejected }: BoardRow): string {
  if (late.length === 0) return '';
  const verdict = lateRejected === null ? 'belum diputuskan' : lateRejected ? 'tidak dihitung' : 'dihitung';
  return `Soal ${late.join(' ')} (${verdict})`;
}

// BOM membuat Excel membaca huruf beraksen dengan benar.
export const toCsv = (rows: (string | number)[][]) => '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n');

export function resultsCsv(sectionTitles: string[], rows: BoardRow[]): string {
  const header = ['Nomor', 'Nama', 'Status', ...sectionTitles, 'Skor', 'Skor maksimal', 'Persen', 'Keluar halaman', 'Terkirim terlambat'];
  const lines = rows.map((row) => [
    row.number,
    row.name,
    STATUS_LABELS[row.status],
    ...sectionTitles.map((_, i) => row.sectionScores[i] ?? ''),
    row.score?.earned ?? '',
    row.score?.total ?? '',
    row.score?.percent ?? '',
    row.score ? row.leaves : '',
    lateNote(row),
  ]);
  return toCsv([header, ...lines]);
}
