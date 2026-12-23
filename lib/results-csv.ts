import { attemptStatus, STATUS_LABELS } from './attempt';
import { scoreExam } from './scoring';
import type { Attempt, Exam, Participant } from './types';

/** Kutip nilai, dan cegah nama seperti "=RUMUS()" dijalankan Excel. */
function cell(value: string | number): string {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function resultsCsv(exam: Exam, rows: { participant: Participant; attempt?: Attempt }[], now: number): string {
  const header = ['Nomor', 'Nama', 'Status', ...exam.sections.map((s) => s.title), 'Skor', 'Skor maksimal', 'Persen', 'Keluar halaman'];
  const lines = rows.map(({ participant, attempt }) => {
    const answers = attempt?.answers ?? {};
    const score = scoreExam(exam, answers);
    return [
      participant.number,
      participant.name,
      STATUS_LABELS[attemptStatus(attempt, now)],
      ...exam.sections.map((s) => (attempt ? scoreExam(exam, answers, s.questions).earned : '')),
      attempt ? score.earned : '',
      score.total,
      attempt ? score.percent : '',
      attempt?.leaves ?? '',
    ];
  });
  // BOM membuat Excel membaca huruf beraksen dengan benar.
  return '\uFEFF' + [header, ...lines].map((line) => line.map(cell).join(',')).join('\r\n');
}
