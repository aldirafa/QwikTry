/** Bantuan kecil untuk membaca XML berkas Office. Hanya memakai DOM dasar supaya bisa dites tanpa browser. */
export const parseXml = (text: string): Element => new DOMParser().parseFromString(text, 'text/xml').documentElement as Element;

export const kids = (node: Node | undefined): Element[] =>
  node ? (Array.from(node.childNodes).filter((child) => child.nodeType === 1) as Element[]) : [];

export const kid = (node: Node | undefined, name: string): Element | undefined => kids(node).find((child) => child.localName === name);

/** Cari turunan pertama, atau semua turunan, dengan nama itu. */
export const within = (node: Element, name: string): Element[] =>
  kids(node).flatMap((child) => (child.localName === name ? [child] : within(child, name)));

/** Atribut dicari tanpa awalan namespace, misalnya `w:val` cukup ditulis `val`. */
export const attr = (node: Element | undefined, name: string): string | undefined =>
  node ? Array.from(node.attributes).find((a) => a.name === name || a.name.endsWith(`:${name}`))?.value : undefined;

/** Sakelar seperti `<w:b/>`: ada berarti nyala, kecuali nilainya menyatakan mati. */
export const isOn = (node: Element | undefined): boolean => node !== undefined && !['0', 'false', 'off', 'none'].includes(attr(node, 'val') ?? '');
