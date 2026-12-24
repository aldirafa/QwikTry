/** Teks soal memakai Markdown; rumus ditulis di antara tanda $...$ (KaTeX). */
export type RichText = string;

export interface Choice {
  id: string;
  text: RichText;
}

export interface WithImage {
  /** Data URL, atau gambar bawaan demo. */
  image?: string;
  imageAlt?: string;
}

interface BaseQuestion extends WithImage {
  id: string;
  passageId?: string;
  prompt: RichText;
  points: number;
  explanation?: RichText;
  /** Ada selama soal buatan AI belum disetujui guru. Isinya catatan untuk guru, atau kosong. */
  draft?: string;
}

/** Pilihan ganda biasa: tepat satu jawaban benar. */
export interface SingleQuestion extends BaseQuestion {
  type: 'single';
  options: Choice[];
  correctId: string;
}

/** Pilihan ganda kompleks model MCMA: lebih dari satu jawaban benar. */
export interface MultiQuestion extends BaseQuestion {
  type: 'multi';
  options: Choice[];
  correctIds: string[];
}

/** Pilihan ganda kompleks model kategori: Benar/Salah, Sesuai/Tidak Sesuai, dst. */
export interface JudgmentQuestion extends BaseQuestion {
  type: 'judgment';
  labels: [string, string];
  /** `answer: true` berarti label pertama yang benar. */
  statements: (Choice & { answer: boolean })[];
}

/** Isian singkat: dinilai otomatis terhadap daftar jawaban yang diterima. */
export interface ShortQuestion extends BaseQuestion {
  type: 'short';
  accepted: string[];
}

export type Question = SingleQuestion | MultiQuestion | JudgmentQuestion | ShortQuestion;
export type QuestionType = Question['type'];

export interface Passage extends WithImage {
  id: string;
  title: string;
  body: RichText;
  source?: string;
}

/** Satu bagian ujian dengan timer sendiri. TKA punya satu, SNBT punya beberapa. */
export interface Section {
  id: string;
  title: string;
  minutes: number;
  questions: Question[];
}

export interface Exam {
  id: string;
  title: string;
  subject: string;
  passages: Passage[];
  sections: Section[];
  shuffleOptions: boolean;
  /** Jika false, soal kompleks hanya bernilai bila semuanya benar. */
  partialCredit: boolean;
  /** Tampilkan kunci dan pembahasan ke peserta setelah selesai. */
  showReview: boolean;
}

type WithoutKeys<Q extends Question> = Omit<Q, 'correctId' | 'correctIds' | 'accepted' | 'statements' | 'explanation' | 'draft'>;

/** Soal yang aman dikirim ke gawai peserta: tanpa kunci dan pembahasan. */
export type PaperQuestion =
  | WithoutKeys<SingleQuestion>
  | WithoutKeys<MultiQuestion>
  | (WithoutKeys<JudgmentQuestion> & { statements: Choice[] })
  | WithoutKeys<ShortQuestion>;

/** Naskah ujian untuk peserta. Setiap Exam juga bisa dipakai sebagai Paper, tetapi tidak sebaliknya. */
export interface Paper extends Omit<Exam, 'sections'> {
  sections: (Omit<Section, 'questions'> & { questions: PaperQuestion[] })[];
}

export interface Participant {
  number: string;
  name: string;
}

/** Jadwal pelaksanaan satu ujian. Token hanya berlaku di antara opensAt dan closesAt. */
export interface ExamSession {
  id: string;
  /** Salinan ujian saat sesi dibuat, supaya edit guru tidak mengubah ujian yang berjalan. */
  exam: Exam;
  name: string;
  token: string;
  opensAt: number;
  closesAt: number;
  /** Kosong berarti siapa pun yang punya token boleh masuk dengan nama sendiri. */
  roster: Participant[];
  /** Khusus demo: waktu mulai peserta simulasi. */
  simulatedSince?: number;
}

export type Answer = string | string[] | Record<string, boolean>;
export type Answers = Record<string, Answer>;

export interface Attempt {
  sessionId: string;
  participant: Participant;
  seed: number;
  startedAt: number;
  sectionIndex: number;
  sectionStartedAt: number;
  /** Tambahan waktu dari pengawas untuk bagian yang sedang berjalan. */
  extraMinutes: number;
  currentQuestionId: string;
  answers: Answers;
  flagged: string[];
  /** Berapa kali peserta meninggalkan halaman ujian. */
  leaves: number;
  away: boolean;
  lastSeenAt: number;
  finishedAt: number | null;
}
