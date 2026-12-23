import { expect, test } from 'bun:test';
import { DOMParser } from '@xmldom/xmldom';
import { strToU8, zipSync } from 'fflate';
import { isExam } from '@/lib/exam-file';
import { importWord } from '@/lib/word';

Object.assign(globalThis, { DOMParser });

const NS = 'xmlns:w="w" xmlns:m="m" xmlns:r="r" xmlns:a="a" xmlns:o="o"';
const NUMBERING = `<w:numbering ${NS}>
  ${[['0', 'decimal', '%1.'], ['1', 'upperLetter', '%1.'], ['2', 'decimal', '%1)']].map(([id, format, text]) =>
    `<w:abstractNum w:abstractNumId="${id}"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${text}"/></w:lvl></w:abstractNum>`).join('')}
  <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
  ${[[2, 1], [3, 1], [4, 2]].map(([id, from]) =>
    `<w:num w:numId="${id}"><w:abstractNumId w:val="${from}"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')}
</w:numbering>`;

const run = (text: string, props = '') => `<w:r><w:rPr>${props}</w:rPr><w:t>${text}</w:t></w:r>`;
const p = (content: string, list?: number) =>
  `<w:p>${list ? `<w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${list}"/></w:numPr></w:pPr>` : ''}${content.startsWith('<') ? content : run(content)}</w:p>`;
const table = (rows: string[][]) =>
  `<w:tbl>${rows.map((row) => `<w:tr>${row.map((cell) => `<w:tc>${p(cell)}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;

function read(...body: string[]) {
  return importWord(
    zipSync({
      'word/document.xml': strToU8(`<w:document ${NS}><w:body>${body.join('')}</w:body></w:document>`),
      'word/numbering.xml': strToU8(NUMBERING),
      'word/_rels/document.xml.rels': strToU8('<Relationships><Relationship Id="r1" Target="media/a.png"/></Relationships>'),
      'word/media/a.png': new Uint8Array([1, 2, 3]),
    }),
  );
}
const texts = (q: { options?: { text: string }[] }) => q.options?.map((o) => o.text);

test('nomor dan huruf otomatis dihitung ulang, daftar di dalam soal tidak menjadi soal', () => {
  const { questions, warnings } = read(
    p('Kop sekolah'),
    p('Urutkan.', 1), p('panen', 4), p('semai', 4), p('siram', 4), p('1-2', 2), p('2-1', 2), p('Kunci: B'),
    p('Soal dua', 1), p('ya', 3), p('tidak', 3), p('Kunci: A'),
  );
  expect(warnings).toEqual([]);
  expect(questions).toHaveLength(2);
  expect(questions[0].prompt).toBe('Urutkan.\n\n1) panen\n\n2) semai\n\n3) siram');
  expect(questions[0]).toMatchObject({ type: 'single', options: [{ text: '1-2' }, { text: '2-1' }] });
  expect(texts(questions[1] as never)).toEqual(['ya', 'tidak']);
});

test('kunci ditebak dari pilihan yang ditandai, dan guru diberi tahu', () => {
  const { questions, warnings } = read(
    p('1. Pilih'), `<w:p>${run('A. satu')}<w:r><w:tab/></w:r>${run('B. dua', '<w:b/>')}</w:p>`,
    p('2. Pilih'), p('A. satu'), p(run('B. dua', '<w:highlight w:val="yellow"/>')), p(run('C. tiga', '<w:color w:val="FF0000"/>')),
    p('II. ISIAN'),
  );
  expect(questions.map((q) => q.type)).toEqual(['single', 'multi']);
  expect(questions[0]).toMatchObject({ options: [{ text: 'satu' }, { text: 'dua' }] });
  expect(warnings).toEqual([
    'Soal 1: kunci ditebak dari pilihan yang dicetak tebal (B).',
    'Soal 2: teks setelah pilihan tidak dimasukkan: "II. ISIAN".',
    'Soal 2: kunci ditebak dari pilihan yang diberi warna (B, C).',
  ]);
});

test('tabel pernyataan, tabel data, dan tabel tata letak pilihan', () => {
  const { questions } = read(
    p('1. Tentukan.'), table([['No', 'Pernyataan', 'Sesuai', 'Tidak Sesuai'], ['1', 'Bumi bulat', '√', ''], ['2', 'Bulan planet', '', 'v']]),
    p('2. Cermati.'), table([['Bulan', 'Ikat'], ['Maret', '20']]), table([['A. 1', 'C. 3'], ['B. 2', 'D. 4']]), p('Kunci: C'),
  );
  expect(questions[0]).toMatchObject({
    type: 'judgment', labels: ['Sesuai', 'Tidak sesuai'], statements: [{ text: 'Bumi bulat', answer: true }, { text: 'Bulan planet', answer: false }],
  });
  expect(questions[1].prompt).toContain('| Bulan | Ikat |\n| --- | --- |\n| Maret | 20 |');
  expect(texts(questions[1] as never)).toEqual(['1', '2', '3', '4']);
});

test('teks bacaan dipasangkan ke soalnya', () => {
  const { questions, passages } = read(
    p('Bacalah teks berikut untuk soal nomor 1 s.d. 2!'), p('Kebun Sekolah'), p('Paragraf satu.'), p('Paragraf dua.'), p('Sumber: Rekaan'),
    ...['1. a', '2. b', '3. c'].flatMap((q) => [p(q), p('Kunci: x')]),
  );
  expect(passages).toMatchObject([{ title: 'Kebun Sekolah', body: 'Paragraf satu.\n\nParagraf dua.', source: 'Rekaan' }]);
  expect(questions.map((q) => q.passageId)).toEqual([passages[0].id, passages[0].id, undefined]);
});

test('kunci di akhir dokumen', () => {
  const soal = ['1. a', 'A. x', 'B. y', '2. b', 'A. x', 'B. y', 'C. z', '3. c'].map((t) => p(t));
  for (const kunci of [
    [p('KUNCI JAWABAN'), p('1. B   2. A, C   3. 42')],
    [p('Kunci Jawaban:'), p('1. B'), p('2. A dan C'), p('3. 42'), p('PEMBAHASAN'), p('1. Karena.')],
    [p('Kunci'), table([['1', '2', '3'], ['B', 'A, C', '42']])],
  ]) {
    const { questions, warnings } = read(...soal, ...kunci);
    expect(warnings).toEqual([]);
    expect(questions.map((q) => q.type)).toEqual(['single', 'multi', 'short']);
    expect(questions[2]).toMatchObject({ accepted: ['42'] });
  }
});

test('rumus, pangkat, dan tanda dolar', () => {
  const m = (t: string) => `<m:r><m:t>${t}</m:t></m:r>`;
  const math = `<m:oMath><m:f><m:num>${m('1')}</m:num><m:den><m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${m('x')}</m:e></m:rad></m:den></m:f>${m('≤')}<m:sSup><m:e>${m('y')}</m:e><m:sup>${m('2')}</m:sup></m:sSup></m:oMath>`;
  const { questions } = read(`<w:p>${run('1. Hitung ')}${math}${run(' cm')}${run('2', '<w:vertAlign w:val="superscript"/>')}${run(' seharga $5')}</w:p>`, p('Kunci: 1'));
  expect(questions[0].prompt).toBe('Hitung $\\frac{1}{\\sqrt{x}}\\le {y}^{2}$ cm$^{2}$ seharga \\$5');
});

test('gambar soal dan gambar pilihan, rumus lama diberi peringatan', () => {
  const image = '<w:r><w:drawing><a:blip r:embed="r1"/></w:drawing></w:r>';
  const { questions, pictures, warnings } = read(
    p('1. Lihat'), p(image), p(image, 2), p(image, 2), p('Kunci: A'),
    `<w:p>${run('2. Nilai ')}<w:r><w:object><o:OLEObject ProgID="Equation.3"/></w:object></w:r></w:p>`, p('Kunci: 3'),
  );
  expect(pictures.get(questions[0].id)!.map((i) => i.label)).toEqual([undefined, 'Gambar A', 'Gambar B']);
  expect(texts(questions[0] as never)).toEqual(['Gambar A', 'Gambar B']);
  expect(questions[1].prompt).toBe('Nilai [rumus tidak terbaca]');
  expect(warnings).toHaveLength(1);
});

test('hasil impor lolos pemeriksaan server, dan berkas .doc lama ditolak dengan arahan', () => {
  const { questions, passages } = read(p('1. a'), p('A. x'), p('B. y'));
  const exam = { title: 't', subject: '', shuffleOptions: true, partialCredit: true, showReview: true, passages, sections: [{ id: 's', title: 's', minutes: 1, questions }] };
  expect(isExam(exam)).toBe(true);
  expect(() => importWord(new Uint8Array([0xd0, 0xcf]))).toThrow('Simpan Sebagai');
});
