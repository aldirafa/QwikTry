import type { Exam, ExamSession, Participant } from '@/lib/types';
import { quizExam } from './exams/kuis';
import { snbtExam } from './exams/snbt';
import { tkaExam } from './exams/tka';

const NAMES = [
  'Adinda Pramesti', 'Bagas Wicaksono', 'Citra Maharani', 'Daffa Ramadhan', 'Elok Puspita', 'Farhan Hidayat',
  'Gita Larasati', 'Hanif Mubarok', 'Intan Permata', 'Joshua Simanjuntak', 'Kirana Dewi', 'Luthfi Hakim',
  'Made Sudarma', 'Nadia Safitri', 'Oktavia Tambunan', 'Putra Mahendra', 'Qonita Azzahra', 'Rizky Saputra',
  'Salma Nuraini', 'Teguh Prasetyo', 'Ulfa Rahmawati', 'Vino Alamsyah', 'Wulan Anggraini', 'Yohanes Lado',
];

export const demoNumber = (index: number) => `26-${String(index + 1).padStart(3, '0')}`;

export const SIMULATED: Participant[] = NAMES.map((name, i) => ({ number: demoNumber(i), name }));
/** Kursi kosong yang dipakai pengunjung demo. */
export const VISITOR: Participant = { number: demoNumber(NAMES.length), name: 'Peserta Demo' };

export const demoExams: Exam[] = [tkaExam, snbtExam, quizExam];

export const DEMO_TOKENS = { tka: 'MELATI', snbt: 'KUNCUP', quiz: 'CENDOL', done: 'SELESA' };

const HOUR = 3_600_000;

export function demoSessions(now: number): ExamSession[] {
  const window = { opensAt: now - HOUR / 4, closesAt: now + 8 * HOUR };
  const roster = [...SIMULATED, VISITOR];
  return [
    // Simulasi dimulai beberapa menit yang lalu supaya papan pengawas langsung hidup.
    { id: 'sesi-tka', exam: tkaExam, name: 'XII IPS 1, sesi pagi', token: DEMO_TOKENS.tka, ...window, roster, simulatedSince: now - 240_000 },
    // Sudah selesai, supaya nilai dan analisis soalnya langsung bisa dilihat.
    { id: 'sesi-selesai', exam: tkaExam, name: 'XII IPS 1, tryout yang sudah selesai', token: DEMO_TOKENS.done, ...window, roster: SIMULATED, simulatedSince: now - 3 * HOUR },
    { id: 'sesi-snbt', exam: snbtExam, name: 'Tryout Sabtu', token: DEMO_TOKENS.snbt, ...window, roster: [VISITOR] },
    { id: 'sesi-kuis', exam: quizExam, name: 'Latihan di kelas', token: DEMO_TOKENS.quiz, ...window, roster: [] },
  ];
}
