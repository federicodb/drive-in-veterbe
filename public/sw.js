// Non conserva niente. Serve solo a tenere il gioco separato da altri siti sullo stesso indirizzo: con un proprio service worker,
// quello di un sito alla radice non intercetta né copia i file del gioco. Lo registra index.html, solo quando serve.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
