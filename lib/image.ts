const MAX_SIDE = 1000;

async function open(blob: Blob): Promise<ImageBitmap> {
  return createImageBitmap(blob).catch(() => {
    throw new Error('Gambar tidak bisa dibaca. Pakai JPG, PNG, atau WebP.');
  });
}

function toDataUrl(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void): string {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  draw(context);
  return canvas.toDataURL('image/jpeg', 0.82);
}

/** Perkecil foto sebelum disimpan, supaya ujian tetap ringan dimuat di HP peserta. */
export async function shrinkImage(blob: Blob): Promise<string> {
  const bitmap = await open(blob);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  return toDataUrl(width, height, (context) => context.drawImage(bitmap, 0, 0, width, height));
}

const LABEL_HEIGHT = 40;
const GAP = 16;

/** Satu soal hanya punya satu gambar, jadi beberapa gambar ditumpuk beserta labelnya. */
export async function stackImages(items: { blob: Blob; label?: string }[]): Promise<string> {
  if (items.length === 1 && !items[0].label) return shrinkImage(items[0].blob);
  const maxHeight = Math.max(260, MAX_SIDE / items.length);
  let y = 0;
  const placed: { bitmap: ImageBitmap; label?: string; y: number; top: number; width: number; height: number }[] = [];
  for (const { blob, label } of items) {
    const bitmap = await open(blob);
    const scale = Math.min(1, MAX_SIDE / bitmap.width, maxHeight / bitmap.height);
    const top = y + (label ? LABEL_HEIGHT : 0);
    const size = { width: bitmap.width * scale, height: bitmap.height * scale };
    placed.push({ bitmap, label, y, top, ...size });
    y = top + size.height + GAP;
  }
  const width = Math.max(240, ...placed.map((p) => p.width));
  return toDataUrl(width, y - GAP, (context) => {
    context.fillStyle = '#1d2445';
    context.font = '600 24px sans-serif';
    for (const p of placed) {
      if (p.label) context.fillText(p.label, 0, p.y + 28);
      context.drawImage(p.bitmap, 0, p.top, p.width, p.height);
    }
  });
}
