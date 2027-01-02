/* MEDTRACK Offline PWA Service Worker (iPhone, Android, iPad & Desktop) */
const CACHE_NAME = 'medtrack-pwa-v15';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/tokens.css',
  './css/layout.css',
  './css/components.css',
  './css/themes.css',
  './js/utils.js',
  './js/icons.js',
  './js/db.js',
  './js/sync.js',
  './js/srs.js',
  './js/seed.js',
  './js/charts.js',
  './js/ambient.js',
  './js/state.js',
  './js/app.js',
  './js/views/dashboard.js',
  './js/views/planner.js',
  './js/views/flashcards.js',
  './js/views/quizzes.js',
  './js/views/revision.js',
  './js/case-importer.js',
  './js/views/clinical.js',
  './js/views/notes.js',
  './js/views/analytics.js',
  './js/views/settings.js',
  './assets/apple-touch-icon.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/crimson-desert-bg.jpg',
  './assets/avatar-airbender-bg.jpg',
  './assets/winter-frost-bg.jpg',
  './assets/harry-potter-bg.jpg',
  './assets/cyberpunk-bg.jpg',
  './assets/assassins-creed-bg.jpg',
  './templates/template_fom_scu.json',
  './bundled-decks/index.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Never intercept local backend REST API calls
  if (url.pathname.startsWith('/api/')) return;
  if (url.origin !== self.location.origin) return;

  // Cache-first for heavy static media & bundled HTML flashcard decks
  if (url.pathname.includes('/assets/') || url.pathname.includes('/bundled-decks/')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-first with offline cache fallback for HTML, CSS, JS, JSON
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone));
      }
      return res;
    }).catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
