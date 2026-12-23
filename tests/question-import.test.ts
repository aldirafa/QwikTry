import { expect, test } from 'bun:test';
import { parsePastedQuestions } from '@/lib/question-import';

test('mengenali keempat tipe soal', () => {
  const { questions, warnings } = parsePastedQuestions(`
1. Ibu kota Jawa Barat adalah …
A. Bandung
B. Bogor
C. Bekasi yang
   sangat luas
Kunci: A
Pembahasan: Sudah jelas.

2) Manakah bilangan prima?
a. 2
b. 3
c. 4
Kunci jawaban: A, B

3. Tentukan benar atau salah.
- Bumi itu bulat. (Benar)
- Matahari adalah planet. (S)

4. 2 + 3 = …
Jawaban: 5 atau lima
`);
  expect(warnings).toEqual([]);
  expect(questions.map((q) => q.type)).toEqual(['single', 'multi', 'judgment', 'short']);
  const [single, multi, judgment, short] = questions;
  if (single.type !== 'single' || multi.type !== 'multi' || judgment.type !== 'judgment' || short.type !== 'short') throw new Error();
  expect(single.options[2].text).toBe('Bekasi yang sangat luas');
  expect(single.correctId).toBe(single.options[0].id);
  expect(single.explanation).toBe('Sudah jelas.');
  expect(multi.correctIds).toEqual([multi.options[0].id, multi.options[1].id]);
  expect(judgment.statements.map((s) => s.answer)).toEqual([true, false]);
  expect(short.accepted).toEqual(['5', 'lima']);
});

test('daftar bernomor di dalam soal tidak menjadi soal baru', () => {
  const { questions } = parsePastedQuestions('1. Urutkan:\n1) panen\n3) tanam\nA. 1-3\nB. 3-1\nKunci: B\n2. Soal dua\nA. ya\n*B. tidak');
  expect(questions).toHaveLength(2);
  expect(questions[0].prompt).toBe('Urutkan:\n1) panen\n3) tanam');
  expect(questions[1]).toMatchObject({ type: 'single' });
});

test('memberi tahu soal tanpa kunci', () => {
  expect(parsePastedQuestions('1. Apa?\nA. x\nB. y').warnings).toEqual(['Soal 1: belum ada kunci jawaban.']);
});
