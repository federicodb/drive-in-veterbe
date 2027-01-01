// Tiene il gioco separato da altri service worker sullo stesso dominio e conserva in cache locale
// i dati statici pesanti (.bin, .glb, riquadri del suolo .webp, miniature e caratteri) per azzerare i download nelle visite successive.
// HTML, JS e CSS non vengono mai intercettati: gli aggiornamenti del codice arrivano sempre subito.
const CACHE = 'viterbo-dati-v1';
const STATICO = /\/(data\/.*\.(bin|webp|json)|assets\/(models|miniature)\/.*\.(glb|webp)|fonts\/.*\.(woff2|css))$/i;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('viterbo-dati-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin || !STATICO.test(u.pathname)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res && res.ok) c.put(req, res.clone()).catch(() => {});
    return res;
  }));
});
