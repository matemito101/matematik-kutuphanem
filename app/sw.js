importScripts('./defter.js?v=13');
const CACHE_AD = 'mk-pwa-v13';
const DB_AD = 'mk-yerel-havuz-v1';
const DB_SURUM = 1;

const KABUK = [
  './index.html?v=13',
  './masa.css?v=13', './olcme.js?v=13', './olcme.css?v=13', './optik.js?v=13',
  './masa.js?v=13', './gunluk.css?v=13', './planlar.js?v=13', './kart.js?v=13', './gunluk.js?v=13',
  './defter.js?v=13',
  './defter.css?v=13',
  './program-atlasi.html',
  './ajanda.html',
  './zevk.html?v=13',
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
      .then(async c => {
        // Bütün sürüm hazır olmadan çalışan sürümü değiştirme.
        await c.addAll(KABUK.map(yol => new Request(yol, {cache: 'reload'})));
        const ana = await (await c.match('./index.html?v=13')).text();
        const defter = await (await c.match('./zevk.html?v=13')).text();
        if (!ana.includes('./gunluk.js?v=13') || !ana.includes('./olcme.js?v=13') || !ana.includes('./masa.js?v=13') || !defter.includes('./defter.css?v=13')) {
          throw Error('Eksik yayın');
        }
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(adlar => Promise.all(adlar.filter(a => a.startsWith('mk-pwa-') && a !== CACHE_AD).map(a => caches.delete(a))))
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

  // Yalnız bu sürümün uygulama dosyalarını önbellekten sun.
  // Eksik bir betik ya da stil yerine asla ana sayfa HTML'i döndürme.
  const yol = u.pathname.slice(new URL(self.registration.scope).pathname.length);
  let dosya = './' + yol + u.search;
  if ((yol === '' || yol === 'index.html') && (!u.searchParams.has('v') || u.searchParams.get('v') === '13')) {
    dosya = './index.html?v=13';
  } else if (yol === 'zevk.html' && !u.search) {
    dosya = './zevk.html?v=13';
  }
  if (!KABUK.includes(dosya)) return;
  e.respondWith(caches.open(CACHE_AD).then(async c =>
    (await c.match(dosya)) || fetch(dosya, {cache:'reload'})
  ));
});
