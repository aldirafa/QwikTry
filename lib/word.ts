/**
 * Baca .docx menjadi baris soal. Semuanya terjadi di browser guru.
 * Nomor dan huruf otomatis dari Word dihitung ulang, karena di dalam berkasnya tidak tertulis.
 */
import { strFromU8, unzipSync } from 'fflate';
import { toLatex } from './omml';
import { INLINE_OPTION, KEY_HEADING, OPTION_LINE, parseLines, QUESTION_LINE, type Imported, type SourceLine } from './question-import';
import { attr, isOn, kid, kids, parseXml, within } from './xml';

const MAX_UNPACKED = 150_000_000;
const IMAGE_TYPES: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp',
};
const UNREADABLE = '[rumus tidak terbaca]';

interface Piece {
  text: string;
  bold?: boolean;
  italic?: boolean;
  /** Pangkat atau indeks di luar editor rumus. */
  shift?: '^' | '_';
  /** Disorot atau diberi warna. */
  colored?: boolean;
  math?: boolean;
}

interface Level {
  start: number;
  format: string;
  text: string;
}

const letters = (n: number) => String.fromCharCode(97 + ((n - 1) % 26)).repeat(Math.ceil(n / 26));
function roman(n: number): string {
  const steps: [number, string][] = [[100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];
  let out = '';
  for (const [value, sign] of steps) for (; n >= value; n -= value) out += sign;
  return out;
}
function formatNumber(n: number, format: string): string {
  switch (format) {
    case 'lowerLetter': return letters(n);
    case 'upperLetter': return letters(n).toUpperCase();
    case 'lowerRoman': return roman(n);
    case 'upperRoman': return roman(n).toUpperCase();
    default: return String(n);
  }
}

function createNumbering(numbering: Element | undefined, styles: Element | undefined) {
  const byId = (name: string, key: string) =>
    new Map(kids(numbering).filter((n) => n.localName === name).map((n) => [attr(n, key), n]));
  const abstracts = byId('abstractNum', 'abstractNumId');
  const lists = byId('num', 'numId');
  const styleOf = new Map(kids(styles).filter((s) => s.localName === 'style').map((s) => [attr(s, 'styleId'), s]));
  const counters = new Map<string, number[]>();
  const started = new Set<string>();

  const level = (list: Element, depth: number): Level => {
    const at = (parent: Element | undefined) => kids(parent).find((l) => l.localName === 'lvl' && attr(l, 'ilvl') === String(depth));
    const override = kids(list).find((o) => o.localName === 'lvlOverride' && attr(o, 'ilvl') === String(depth));
    const node = at(override) ?? at(abstracts.get(attr(kid(list, 'abstractNumId'), 'val')));
    return {
      start: Number(attr(kid(override, 'startOverride'), 'val') ?? attr(kid(node, 'start'), 'val') ?? 1),
      format: attr(kid(node, 'numFmt'), 'val') ?? 'decimal',
      text: attr(kid(node, 'lvlText'), 'val') ?? `%${depth + 1}.`,
    };
  };

  function fromStyle(id: string | undefined): Element | undefined {
    for (let hops = 0; id && hops < 10; hops++) {
      const style = styleOf.get(id);
      const found = kid(kid(style, 'pPr'), 'numPr');
      if (found) return found;
      id = attr(kid(style, 'basedOn'), 'val');
    }
  }

  /** Label paragraf ini, misalnya "3." atau "B.", beserta daftar asalnya. */
  return (props: Element | undefined): { label: string; list: string } | undefined => {
    const own = kid(props, 'numPr');
    const inherited = fromStyle(attr(kid(props, 'pStyle'), 'val'));
    const listId = attr(kid(own, 'numId'), 'val') ?? attr(kid(inherited, 'numId'), 'val');
    const list = lists.get(listId);
    if (!listId || !list) return;
    const depth = Number(attr(kid(own, 'ilvl'), 'val') ?? attr(kid(inherited, 'ilvl'), 'val') ?? 0);

    // Beberapa daftar bisa berbagi satu hitungan, kecuali yang meminta mulai lagi.
    const abstract = attr(kid(list, 'abstractNumId'), 'val') ?? listId;
    const count = counters.get(abstract) ?? [];
    counters.set(abstract, count);
    if (!started.has(listId)) {
      started.add(listId);
      for (const o of kids(list)) if (kid(o, 'startOverride')) delete count[Number(attr(o, 'ilvl'))];
    }
    const { start, format, text } = level(list, depth);
    count[depth] = count[depth] === undefined ? start : count[depth] + 1;
    count.length = depth + 1;

    if (format === 'bullet') return { label: '-', list: `${listId}/${depth}` };
    if (format === 'none') return;
    const label = text.replace(/%(\d)/g, (_, d: string) => {
      const l = level(list, Number(d) - 1);
      return formatNumber(count[Number(d) - 1] ?? l.start, l.format);
    });
    return { label: /^\w+$/.test(label) ? `${label}.` : label, list: `${listId}/${depth}` };
  };
}

const plain = (pieces: Piece[]) => pieces.map((p) => p.text).join('');

function slice(pieces: Piece[], from: number, to = Infinity): Piece[] {
  let at = 0;
  return pieces.flatMap((piece) => {
    const start = Math.max(from - at, 0);
    const end = Math.min(to - at, piece.text.length);
    at += piece.text.length;
    if (end <= start) return [];
    // Rumus tidak pernah dipotong di tengah.
    return [piece.math ? piece : { ...piece, text: piece.text.slice(start, end) }];
  });
}

/** Karakter yang punya arti khusus di Markdown. Rumus LaTeX yang diketik guru dibiarkan. */
const escape = (text: string) =>
  (/\$[^$\s][^$]*[\\^_][^$]*\$/.test(text) ? text : text.replace(/\$/g, '\\$')).replace(/([*`])/g, '\\$1');

function toMarkdown(pieces: Piece[]): string {
  const visible = pieces.filter((p) => p.text.trim() && !p.math);
  // Kalau semuanya tebal, tebalnya tidak membedakan apa pun.
  const allBold = visible.every((p) => p.bold);
  const allItalic = visible.every((p) => p.italic);
  const merged: Piece[] = [];
  for (const p of pieces) {
    const next: Piece = { text: p.text, math: p.math, shift: p.shift, bold: p.bold && !allBold, italic: p.italic && !allItalic };
    const last = merged.at(-1);
    if (last && !next.math && !last.math && last.shift === next.shift && Boolean(last.bold) === Boolean(next.bold) && Boolean(last.italic) === Boolean(next.italic)) {
      last.text += next.text;
    } else merged.push(next);
  }
  return merged
    .map(({ text, math, shift, bold, italic }) => {
      if (math) return `$${text}$`;
      if (shift && text.trim()) return `$${shift}{${/^[\d+\-−]+$/.test(text.trim()) ? text.trim() : `\\text{${text.trim().replace(/[\\{}$%#&_^~]/g, '')}}`}}$`;
      const mark = `${bold ? '**' : ''}${italic ? '*' : ''}`;
      const [, before, body, after] = text.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
      return mark && body ? `${before}${mark}${escape(body)}${mark}${after}` : before + escape(body) + after;
    })
    .join('');
}

const KEYWORD = /^\s*(?:kunci(?:\s+jawaban)?|jawaban|jawab|pembahasan)\s*[:=]\s*/i;
const TYPED_LABEL = /^\s*\*?\s*(?:\d{1,3}\s*[.)]|\(?[A-Ha-h]\s*[.)])\s*/;

/** Satu baris soal. Label seperti "1." atau "Kunci:" dipisah dulu supaya tidak ikut tebal. */
function toLine(pieces: Piece[], extra: Partial<SourceLine>): SourceLine {
  const text = plain(pieces);
  const cut = (text.match(KEYWORD) ?? (extra.list ? null : text.match(TYPED_LABEL)))?.[0].length ?? 0;
  const body = slice(pieces, cut);
  const visible = body.filter((p) => p.text.trim());
  return {
    ...extra,
    text: (text.slice(0, cut) + toMarkdown(body)).replace(/\t/g, '  ').trim(),
    paragraph: true,
    colored: visible.length > 0 && visible.every((p) => p.colored),
    bold: visible.length > 0 && visible.every((p) => p.bold || p.math) && visible.some((p) => p.bold),
  };
}

/** "A. satu   B. dua" di satu baris menjadi dua baris. */
function splitOptions(pieces: Piece[]): Piece[][] {
  const text = plain(pieces);
  if (!OPTION_LINE.test(text.trim())) return [pieces];
  const cuts = [0, ...Array.from(text.matchAll(INLINE_OPTION), (m) => m.index), text.length];
  return cuts.slice(1).map((end, i) => slice(pieces, cuts[i], end));
}

const LABELS: [RegExp, RegExp] = [/^(benar|b|sesuai|ya|tepat|setuju|fakta|mendukung)$/i, /^(salah|s|tidak(\s\S+)?|opini|melemahkan)$/i];
const capital = (text: string) => text[0].toUpperCase() + text.slice(1).toLowerCase();

export function readWord(bytes: Uint8Array): { lines: SourceLine[]; files: Record<string, Uint8Array> } {
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    throw new Error('Berkas ini bukan .docx. Buka di Word, pilih Simpan Sebagai, lalu pilih jenis Word Document (.docx).');
  }
  let files: Record<string, Uint8Array>;
  let unpacked = 0;
  try {
    files = unzipSync(bytes, {
      filter: (file) => /^(word|_rels)\//.test(file.name) && (unpacked += file.originalSize) < MAX_UNPACKED,
    });
  } catch {
    throw new Error('Berkas ini rusak. Buka di Word, simpan ulang, lalu coba lagi.');
  }
  const open = (path: string) => (files[path] ? parseXml(strFromU8(files[path])) : undefined);
  const main = kids(open('_rels/.rels')).find((r) => attr(r, 'Type')?.endsWith('/officeDocument'));
  const path = (attr(main, 'Target') ?? 'word/document.xml').replace(/^\//, '');
  const body = kid(open(path), 'body');
  if (!body) throw new Error('Berkas ini bukan dokumen Word.');

  const targets = new Map(kids(open(path.replace(/([^/]+)$/, '_rels/$1.rels'))).map((r) => [attr(r, 'Id'), attr(r, 'Target') ?? '']));
  const numberOf = createNumbering(open('word/numbering.xml'), open('word/styles.xml'));
  const lines: SourceLine[] = [];

  function paragraph(node: Element, out: SourceLine[]) {
    const props = kid(node, 'pPr');
    const numbered = numberOf(props);
    let pieces: Piece[] = [];
    const rows: Piece[][] = [pieces];
    const images: string[] = [];
    const boxes: Element[] = [];
    let unreadable = false;

    const addImage = (id: string | undefined) => {
      const target = targets.get(id);
      if (!target) return;
      const file = target.startsWith('/') ? target.slice(1) : `word/${target}`;
      if (IMAGE_TYPES[file.split('.').pop()!.toLowerCase()]) images.push(file);
      else unreadable = true;
    };

    function walk(parent: Element, style: Omit<Piece, 'text'>) {
      for (const child of kids(parent)) {
        const add = (text: string) => void pieces.push({ ...style, text });
        switch (child.localName) {
          case 'r': {
            const p = kid(child, 'rPr');
            if (isOn(kid(p, 'vanish'))) break;
            const color = attr(kid(p, 'color'), 'val') ?? '';
            const [, r, g, b] = color.match(/^(..)(..)(..)$/) ?? [];
            const vertical = attr(kid(p, 'vertAlign'), 'val');
            walk(child, {
              bold: isOn(kid(p, 'b')) || /strong/i.test(attr(kid(p, 'rStyle'), 'val') ?? ''),
              italic: isOn(kid(p, 'i')),
              shift: vertical === 'superscript' ? '^' : vertical === 'subscript' ? '_' : undefined,
              colored: isOn(kid(p, 'highlight')) || !/^(auto|ffffff|)$/i.test(attr(kid(p, 'shd'), 'fill') ?? '') || (color !== 'auto' && r !== undefined && !(r === g && g === b)),
            });
            break;
          }
          case 't': add((child.textContent ?? '').replace(/\u00a0/g, ' ')); break;
          case 'tab': add('\t'); break;
          case 'noBreakHyphen': add('-'); break;
          case 'sym':
            // Tanda centang dari huruf Wingdings.
            add(/^F0(FC|FE|50|52)$/i.test(attr(child, 'char') ?? '') ? '✓' : '');
            break;
          case 'br':
          case 'cr':
            if (attr(child, 'type') === undefined || attr(child, 'type') === 'textWrapping') rows.push((pieces = []));
            break;
          case 'oMath': {
            const text = toLatex(child).trim();
            if (text) pieces.push({ text, math: true });
            break;
          }
          case 'drawing':
          case 'pict': {
            const pictures = [...within(child, 'blip').map((b) => attr(b, 'embed')), ...within(child, 'imagedata').map((d) => attr(d, 'id'))];
            const texts = within(child, 'txbxContent');
            pictures.forEach(addImage);
            boxes.push(...texts);
            // Grafik dan bentuk yang digambar di Word tidak tersimpan sebagai gambar.
            if (pictures.length === 0 && texts.length === 0) unreadable = true;
            break;
          }
          case 'object':
            // MathType dan Equation 3.0: isinya hanya bisa dibuka oleh programnya.
            unreadable = true;
            add(UNREADABLE);
            break;
          case 'AlternateContent':
            walk(kid(child, 'Choice') ?? child, style);
            break;
          case 'pPr': case 'rPr': case 'del': case 'moveFrom': case 'instrText': case 'delText': case 'Fallback':
            break;
          default:
            walk(child, style);
        }
      }
    }
    walk(node, {});

    const parts = rows.flatMap(splitOptions);
    parts.forEach((part, i) => {
      const line = toLine(part, i === 0 ? { list: numbered?.list, images, unreadable } : {});
      if (i === 0 && numbered && (line.text || images.length)) line.text = `${numbered.label} ${line.text}`.trim();
      if (line.text || line.images?.length || line.unreadable) out.push(line);
    });
    boxes.forEach((box) => blocks(box, out));
  }

  function table(node: Element, out: SourceLine[]) {
    const cells = kids(node)
      .filter((row) => row.localName === 'tr')
      .map((row) =>
        kids(row)
          .filter((cell) => cell.localName === 'tc')
          .map((cell) => {
            const content: SourceLine[] = [];
            blocks(cell, content);
            return content;
          }),
      );
    const text = (cell: SourceLine[] | undefined) => (cell ?? []).map((l) => l.text).join(' ').trim();
    const head = (cells[0] ?? []).map(text);
    const [yes, no] = head.slice(-2).map((h) => h.replace(/[*_]/g, ''));

    // Tabel pernyataan khas TKA: kolom terakhirnya Benar dan Salah.
    if (head.length >= 3 && LABELS[0].test(yes) && LABELS[1].test(no)) {
      const statements = cells.slice(1).flatMap((row) => {
        const [first, second] = row.slice(-2).map((cell) => text(cell) !== '');
        const statement = text(row.at(-3));
        return statement ? [{ text: statement.replace(/^(-|\(?\w{1,2}[.)])\s+/, ''), answer: first === second ? null : first }] : [];
      });
      const full = (label: string) => (/^b$/i.test(label) ? 'Benar' : /^s$/i.test(label) ? 'Salah' : capital(label));
      out.push({ text: '', paragraph: true, judgment: { labels: [full(yes), full(no)], statements } });
      return;
    }

    const values = cells.map((row) => row.map(text));
    const last = out.at(-1);
    const isKeys = last !== undefined && (KEY_HEADING.test(last.text) || last.keys === true);
    const flat = cells.flatMap((row) =>
      row.flatMap((cell, i) => {
        // Label dan isinya sering ditaruh di dua kolom terpisah.
        const before = text(row[i - 1]);
        const isLabel = (value: string) => /^(\d{1,3}[.)]|[A-Ha-h][.)]?)$/.test(value);
        if (isLabel(text(cell)) && row[i + 1]?.length) return [];
        if (i > 0 && isLabel(before) && cell.length) {
          return [{ ...cell[0], list: row[i - 1][0].list, text: `${/\w$/.test(before) ? `${before}.` : before} ${cell[0].text}` }, ...cell.slice(1)];
        }
        return cell;
      }),
    );
    const isLayout = flat.some((l) => OPTION_LINE.test(l.text) || QUESTION_LINE.test(l.text));
    if (!isKeys && (isLayout || (cells.length <= 1 && head.length <= 1))) out.push(...flat);
    else {
      const width = Math.max(...cells.map((row) => row.length));
      const row = (values: string[]) => `| ${Array.from({ length: width }, (_, i) => (values[i] ?? '').replace(/\|/g, '\\|')).join(' | ')} |`;
      out.push({
        text: [row(values[0]), row(Array(width).fill('---')), ...values.slice(1).map(row)].join('\n'),
        paragraph: true,
        cells: values,
        keys: isKeys,
        images: flat.flatMap((l) => l.images ?? []),
        unreadable: flat.some((l) => l.unreadable),
      });
    }
  }

  function blocks(parent: Element, out: SourceLine[]) {
    for (const child of kids(parent)) {
      if (child.localName === 'p') paragraph(child, out);
      else if (child.localName === 'tbl') table(child, out);
      else if (['sdt', 'sdtContent', 'ins', 'customXml'].includes(child.localName)) blocks(child, out);
    }
  }
  blocks(body, lines);
  return { lines, files };
}

export interface Picture {
  blob: Blob;
  label?: string;
}

/** Soal dari berkas Word. Gambarnya dikembalikan terpisah, karena baru bisa diperkecil di browser. */
export function importWord(bytes: Uint8Array): Omit<Imported, 'images' | 'notes'> & { pictures: Map<string, Picture[]> } {
  const { lines, files } = readWord(bytes);
  const { questions, passages, warnings, images } = parseLines(lines);
  const pictures = new Map<string, Picture[]>();
  for (const [id, list] of images) {
    const found = list.flatMap(({ file, label }) =>
      files[file] ? [{ blob: new Blob([files[file].slice()], { type: IMAGE_TYPES[file.split('.').pop()!.toLowerCase()] }), label }] : [],
    );
    if (found.length > 0) pictures.set(id, found);
  }
  return { questions, passages, warnings, pictures };
}
