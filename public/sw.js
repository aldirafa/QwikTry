// Menjaga halaman ujian tetap bisa dibuka ulang saat internet putus. Hanya aktif di /ujian.
const CACHE = 'qwiktry-ujian';
const PAGE = '/ujian';
const PAGE_TIMEOUT = 4000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const isAsset = (url) => url.origin === location.origin && url.pathname.startsWith('/_next/static/');

async function asset(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function page(request) {
  const cache = await caches.open(CACHE);
  try {
    // Wi-Fi yang tersambung tetapi tanpa internet membuat permintaan menggantung, jadi dibatasi.
    const response = await fetch(request, { signal: AbortSignal.timeout(PAGE_TIMEOUT) });
    if (!response.ok) throw new Error(String(response.status));
    await cache.put(PAGE, response.clone());
    return response;
  } catch (cause) {
    const saved = await cache.match(PAGE);
    if (saved) return saved;
    throw cause;
  }
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate' && url.pathname === PAGE) event.respondWith(page(event.request));
  else if (isAsset(url)) event.respondWith(asset(event.request));
});

// Dipanggil sebelum ujian mulai: simpan semua berkas yang sudah dipakai halaman ini, buang sisa versi lama.
self.addEventListener('message', (event) => {
  const { assets } = event.data;
  const save = async () => {
    const cache = await caches.open(CACHE);
    const wanted = new Set(assets.filter((url) => isAsset(new URL(url))));
    for (const request of await cache.keys()) if (isAsset(new URL(request.url)) && !wanted.has(request.url)) await cache.delete(request);
    const missing = [];
    for (const url of wanted) if (!(await cache.match(url))) missing.push(url);
    await cache.addAll([PAGE, ...missing]);
  };
  event.waitUntil(save().then(() => event.ports[0].postMessage(true), () => event.ports[0].postMessage(false)));
});
