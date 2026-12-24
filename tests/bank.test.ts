import { expect, test } from 'bun:test';
import { addToExam, pickQuestions, searchBank } from '@/lib/bank';
import { tkaExam } from '@/lib/demo/exams/tka';
import { allQuestions, blankExam } from '@/lib/exam';
import { analyzeItems } from '@/lib/item-analysis';
import type { Answers, Exam } from '@/lib/types';

const filter = { query: '', type: '' as const, excludeExamId: '' };

test('bank soal: soal yang sama tampil sekali, ujian yang diedit tidak ikut', () => {
  const copy = { ...tkaExam, id: 'salinan' };
  expect(searchBank([tkaExam, copy], filter)).toHaveLength(allQuestions(tkaExam).length);
  expect(searchBank([tkaExam], { ...filter, excludeExamId: tkaExam.id })).toEqual([]);
  expect(searchBank([tkaExam], { ...filter, query: 'tidak mungkin ada' })).toEqual([]);
});

test('soal yang diambil mendapat id baru, dan teks bacaannya ikut satu kali', () => {
  const withPassage = allQuestions(tkaExam).filter((q) => q.passageId === tkaExam.passages[0].id).slice(0, 2);
  const refs = withPassage.map((q) => ({ examId: tkaExam.id, questionId: q.id }));
  const blank = blankExam();
  const once = addToExam(blank, blank.sections[0].id, pickQuestions([tkaExam], refs));
  const twice = addToExam(once, blank.sections[0].id, pickQuestions([tkaExam], refs));
  expect(twice.passages).toHaveLength(1);
  const questions = allQuestions(twice);
  expect(questions).toHaveLength(4);
  expect(new Set([...questions, ...withPassage].map((q) => q.id)).size).toBe(6);
  expect(questions.every((q) => q.passageId === twice.passages[0].id)).toBe(true);
});

const options = ['a', 'b', 'c'].map((id) => ({ id, text: id }));
const exam: Exam = {
  ...blankExam(),
  sections: [{
    id: 's', title: 's', minutes: 1,
    questions: [
      { id: 'q1', type: 'single', prompt: '1', points: 1, options, correctId: 'a' },
      { id: 'q2', type: 'single', prompt: '2', points: 2, options, correctId: 'a' },
      { id: 'q3', type: 'short', prompt: '3', points: 4, accepted: ['5'] },
    ],
  }],
};

test('analisis butir: kesukaran, daya pembeda, dan kunci yang mencurigakan', () => {
  // Separuh peserta paham (soal 3 benar). Soal 1 sejalan, soal 2 terbalik.
  const answers: Answers[] = Array.from({ length: 20 }, (_, i) => (i < 10 ? { q1: 'a', q2: 'b', q3: '5' } : { q1: 'b', q2: i < 14 ? 'a' : 'b', q3: '6' }));
  const { participants, items: [one, two, three] } = analyzeItems(exam, answers);
  expect(participants).toBe(20);
  expect(one).toMatchObject({ ease: 0.5, notes: [] });
  expect(one.discrimination).toBeCloseTo(1);
  expect(two.ease).toBe(0.2);
  expect(two.discrimination!).toBeLessThanOrEqual(0);
  expect(two.notes.join()).toContain('Paling banyak dijawab B, padahal kuncinya A');
  expect(three.choices).toEqual([{ label: '', text: '5', count: 10, isKey: true }, { label: '', text: '6', count: 10, isKey: false }]);
});

test('analisis butir: urutan peserta tidak mengubah hasil, dan peserta sedikit tidak diberi daya pembeda', () => {
  const answers: Answers[] = Array.from({ length: 11 }, (_, i) => ({ q1: i % 2 ? 'a' : 'b', q2: i % 3 ? 'a' : 'c' }));
  const values = (list: Answers[]) => analyzeItems(exam, list).items.map((i) => i.discrimination!.toFixed(9));
  expect(values(answers)).toEqual(values([...answers].reverse()));
  expect(analyzeItems(exam, answers.slice(0, 9)).items[0].discrimination).toBeNull();
  expect(analyzeItems(exam, []).items).toEqual([]);
  expect(analyzeItems(exam, answers).items[2].blank).toBe(11);
});
