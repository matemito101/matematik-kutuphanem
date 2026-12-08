const CACHE_AD = 'mk-pwa-v5';
const DB_AD = 'mk-yerel-havuz-v1';
const DB_SURUM = 1;

const KABUK = [
  './',
  './index.html',
  './program-atlasi.html',
  './manifest.webmanifest?v=4',
  './icon-192.png?v=4',
  './icon-512.png?v=4',
  './icon-maskable-512.png?v=4'
];

function dbAc() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_AD, DB_SURUM);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
      if (!db.objectStoreNames.contains('dosyalar')) db.createObjectStore('dosyalar', {keyPath: 'yol'});
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function yerelDosyaYaniti(istekYolu) {
  // Biçim: .../yerel-dosya/<encodeURIComponent(yol)>/<dosyaAd>
  const isaret = '/yerel-dosya/';
  const idx = istekYolu.indexOf(isaret);
  if (idx === -1) return null;
  const kalan = istekYolu.slice(idx + isaret.length);
  const bol = kalan.indexOf('/');
  const sifreliYol = bol === -1 ? kalan : kalan.slice(0, bol);
  const yol = decodeURIComponent(sifreliYol);

  const db = await dbAc();
  const kayit = await new Promise((resolve, reject) => {
    const tx = db.transaction('dosyalar', 'readonly');
    const r = tx.objectStore('dosyalar').get(yol);
    r.onsuccess = () => resolve(r.result || null);
    r.onerror = () => reject(r.error);
  });
  db.close();

  if (!kayit || !kayit.blob) {
    return new Response('Bu dosya henüz telefon hafızasına indirilmemiş.', {
      status: 404,
      headers: {'Content-Type': 'text/plain; charset=utf-8'}
    });
  }
  const tur = kayit.tur || kayit.blob.type || 'application/octet-stream';
  const ad = encodeURIComponent(kayit.dosyaAd || 'dosya.pdf');
  return new Response(kayit.blob, {
    status: 200,
    headers: {
      'Content-Type': tur.startsWith('text/html') ? 'text/html; charset=utf-8' : tur,
      'Content-Length': String(kayit.blob.size),
      'Content-Disposition': `inline; filename*=UTF-8''${ad}`,
      'Cache-Control': 'no-store'
    }
  });
}

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_AD)
      .then(c => c.addAll(KABUK))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(adlar => Promise.all(adlar.filter(a => a !== CACHE_AD).map(a => caches.delete(a))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;

  if (u.pathname.includes('/yerel-dosya/')) {
    e.respondWith(
      yerelDosyaYaniti(u.pathname).catch(err => new Response('Hafıza okuma hatası: ' + err, {status: 500}))
    );
    return;
  }

  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok) {
          const kopya = res.clone();
          caches.open(CACHE_AD).then(c => c.put(req, kopya)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html') || caches.match('./')))
  );
});
