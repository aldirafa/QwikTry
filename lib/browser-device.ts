import { Rejected, type Device, type Saved } from './exam-client';
import type { Paper } from './types';

const KEY = 'qwiktry-ujian-v1';
const TIMEOUT = 10_000;
/** Mengunduh naskah bergambar di jaringan lambat butuh waktu lebih lama. */
const DOWNLOAD_TIMEOUT = 60_000;
const PREPARE_TIMEOUT = 20_000;

// Naskah bisa beberapa MB karena gambar, melebihi batas localStorage.
function paperStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(KEY, 1);
    open.onupgradeneeded = () => open.result.createObjectStore('paper');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const database = open.result;
      const transaction = database.transaction('paper', mode);
      const request = run(transaction.objectStore('paper'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = transaction.onerror = () => reject(transaction.error);
      transaction.addEventListener('complete', () => database.close());
    };
  });
}

function askWorker(worker: ServiceWorker, message: unknown): Promise<unknown> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = (event) => resolve(event.data);
    worker.postMessage(message, [channel.port2]);
  });
}

async function cachePage(paper: Paper): Promise<void> {
  // Font rumus baru diunduh browser saat rumus pertama tampil. Ambil sekarang, jangan tunggu internet putus.
  if (JSON.stringify(paper).includes('$')) {
    await Promise.allSettled([...document.fonts].filter((font) => font.family.replace(/"/g, '').startsWith('KaTeX')).map((font) => font.load()));
  }
  const { active } = await navigator.serviceWorker.ready;
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
  const declared = [...document.querySelectorAll<HTMLScriptElement>('script[src]')].map((script) => script.src);
  if (active) await askWorker(active, { assets: [...new Set([...loaded, ...declared])] });
}

export const browserDevice: Device = {
  read() {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    } catch {
      return null;
    }
  },
  write(saved) {
    try {
      if (saved) localStorage.setItem(KEY, JSON.stringify(saved));
      else localStorage.removeItem(KEY);
    } catch {
      // Penyimpanan penuh atau diblokir. Data tetap ada di memori dan terus dikirim ke server.
    }
  },
  readPaper: () => paperStore<Paper | undefined>('readonly', (store) => store.get('naskah')).then((paper) => paper ?? null, () => null),
  writePaper: (paper) =>
    paperStore('readwrite', (store) => (paper ? store.put(paper, 'naskah') : store.delete('naskah')) as IDBRequest<unknown>).then(
      () => {},
      () => {},
    ),
  async prepare(paper) {
    if (!('serviceWorker' in navigator)) return;
    const timeout = new Promise<void>((resolve) => setTimeout(resolve, PREPARE_TIMEOUT));
    await Promise.race([cachePage(paper).catch(() => {}), timeout]);
  },
  async post(action, body) {
    let response: Response;
    try {
      response = await fetch(`/api/ujian/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(action === 'siapkan' ? DOWNLOAD_TIMEOUT : TIMEOUT),
      });
    } catch {
      throw new Error('Tidak bisa menghubungi server. Periksa internetmu, lalu coba lagi.');
    }
    const reply = await response.json().catch(() => null);
    if (!response.ok || reply === null) throw new Rejected(response.ok ? 502 : response.status, reply?.reason ?? 'Server sedang bermasalah. Coba lagi sebentar.');
    return reply;
  },
  newKey: () => Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, '0')).join(''),
  now: () => Date.now(),
  later(run, ms) {
    const timer = setTimeout(run, ms);
    return () => clearTimeout(timer);
  },
};
