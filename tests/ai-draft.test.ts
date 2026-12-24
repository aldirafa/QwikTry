import { expect, test } from 'bun:test';
import { buildPrompt, readReply, type DraftRequest } from '@/lib/ai-draft';
import { blankExam, blankQuestion, examProblems } from '@/lib/exam';
import { isExam } from '@/lib/exam-file';
import { toPaper } from '@/lib/paper';
import type { Exam } from '@/lib/types';

const request: DraftRequest = { task: 'new', material: 'Fotosintesis', count: 4, types: ['single', 'multi', 'judgment', 'short'], level: 'Sedang', passage: false };

test('contoh bentuk di perintah bisa dibaca kembali untuk semua tipe', () => {
  const prompt = buildPrompt(request);
  expect(prompt).toContain('Fotosintesis');
  const { questions, warnings } = readReply(prompt.slice(prompt.indexOf('Ikuti contoh')));
  expect(warnings).toEqual([]);
  expect(questions.map((q) => q.type)).toEqual(request.types);
  expect(questions.every((q) => q.explanation === 'alasan singkat')).toBe(true);
});

const REPLY = `Tentu, ini soalnya:

\`\`\`text
Bacalah teks berikut untuk soal nomor 1 sampai 2
Hutan Bakau
Bakau menahan abrasi.

Akarnya menjadi rumah ikan.
1. Nilai $\\frac{1}{2}$ dari 10 adalah …
A. 5
B. 10
Kunci: A
Pembahasan: $10 \\times 0,5 = 5$.
Catatan untuk guru: tambahkan gambar bakau
2. Fungsi bakau?
Kunci: menahan abrasi
\`\`\`

Semoga membantu! Mau dibuatkan lagi?`;

test('jawaban AI menjadi draf, dan basa-basinya dibuang', () => {
  const { questions, passages } = readReply(REPLY);
  expect(passages).toMatchObject([{ title: 'Hutan Bakau', body: 'Bakau menahan abrasi.\n\nAkarnya menjadi rumah ikan.' }]);
  expect(questions).toMatchObject([
    { type: 'single', prompt: 'Nilai $\\frac{1}{2}$ dari 10 adalah …', explanation: '$10 \\times 0,5 = 5$.', draft: 'tambahkan gambar bakau' },
    { type: 'short', accepted: ['menahan abrasi'], draft: '' },
  ]);
  expect(readReply('Maaf, saya tidak bisa.').questions).toEqual([]);
});

test('sesi tertahan sampai draf disetujui, dan catatan draf tidak sampai ke peserta', () => {
  const { questions, passages } = readReply(REPLY);
  const base = blankExam();
  const exam: Exam = { ...base, passages, sections: [{ ...base.sections[0], questions }] };
  expect(isExam(exam)).toBe(true);
  expect(examProblems(exam)).toEqual(['Soal 1: draf AI belum disetujui.', 'Soal 2: draf AI belum disetujui.']);
  expect(JSON.stringify(toPaper(exam))).not.toContain('draft');
  expect(blankQuestion('multi', questions[0]).draft).toBe('tambahkan gambar bakau');
  const approved = { ...exam, sections: [{ ...exam.sections[0], questions: questions.map((q) => ({ ...q, draft: undefined })) }] };
  expect(examProblems(approved)).toEqual([]);
});
