/** Bentuk data yang dipertukarkan halaman sekolah dengan server. */
import type { Analysis } from './item-analysis';
import type { Board } from './board';
import type { Exam, Participant } from './types';

export const ROLE_LABELS = { admin: 'Admin sekolah', guru: 'Guru', pengawas: 'Pengawas' } as const;
export type Role = keyof typeof ROLE_LABELS;

export const MIN_PASSWORD = 8;
/** Pilihan lama penyimpanan data siswa, dalam bulan. */
export const RETENTION_CHOICES = [1, 3, 6, 12, 24];

export interface Person {
  id: string;
  name: string;
  role: Role;
}

export interface CurrentUser extends Person {
  username: string;
  mustChange: boolean;
}

export interface Account extends Person {
  username: string;
  active: boolean;
}

export interface NewPassword {
  username: string;
  password: string;
}

export interface ExamSummary {
  title: string;
  questions: number;
  minutes: number;
  sections: number;
  problems: number;
}

export interface ExamItem extends ExamSummary {
  id: string;
  owner: Person;
  /** Guru lain yang ikut boleh mengedit. */
  shared: Person[];
}

export interface ExamDraft {
  exam: Exam;
  /** Dipakai untuk menolak simpanan yang akan menimpa perubahan orang lain. */
  rev: number;
}

export interface SchoolClass {
  id: string;
  name: string;
  roster: Participant[];
}

export interface SessionItem {
  id: string;
  name: string;
  examTitle: string;
  token: string;
  opensAt: number;
  closesAt: number;
  owner: string | null;
  deletesAt: number;
}

export interface SchoolBoard extends Board {
  now: number;
  /** Pembuat sesi dan admin: boleh melihat nilai dan mengatur sesi. */
  manager: boolean;
  supervisors: string[];
}

export interface SessionAnalysis {
  name: string;
  analysis: Analysis;
}

export interface Settings {
  schoolName: string;
  retentionMonths: number;
  /** Guru boleh memakai AI untuk menyusun soal. Mati sampai sekolah memutuskan. */
  aiAllowed: boolean;
}

export type ParticipantAction =
  | { action: 'waktu'; minutes: number }
  | { action: 'akhiri' }
  | { action: 'buka'; minutes: number }
  | { action: 'hapus' }
  | { action: 'pindah'; code: string }
  | { action: 'terlambat'; reject: boolean };
