// Offline mode. Keeps a copy of the app and the lessons on the device.
// Online: always fetch the newest copy and save it. Offline: use the saved copy.
// shortcut: on a very slow connection this waits for the network before falling back, so the app can
// feel slow there. Switch to "saved copy first, refresh in the background" if that becomes a problem.
// shortcut: sound clips are saved the first time each one is played, not all at once. Add a
// "download all sounds" step when recordings exist.
const CACHE = 'rihla-v7';
const SHELL = [
  './',
  'app/app.css',
  'app/app.js',
  'app/core.js',
  'app/exercises.js',
  'app/fx.js',
  'app/little.js',
  'app/parent.js',
  'app/record.js',
  'app/review.js',
  'app/store.js',
  'app/trace.js',
  'engine/answers.js',
  'engine/arabic.js',
  'engine/backup.js',
  'engine/confusion.js',
  'engine/difficulty.js',
  'engine/memory.js',
  'engine/rewards.js',
  'engine/review.js',
  'engine/session.js',
  'engine/settings.js',
  'engine/trace.js',
  'engine/walk.js', 'engine/words.js', 'app/library.js',
  'fonts/ScheherazadeNew-Regular.ttf', 'fonts/Cairo-Variable.ttf', 'fonts/ArefRuqaa-Regular.ttf', 'fonts/fredoka-latin.woff2', 'fonts/nunito-latin.woff2',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'index.html',
  'manifest.webmanifest',
  'record.html',
  'review.html',
];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL);
  const course = await (await fetch('content/course.json')).json();
  await cache.addAll(['content/course.json', 'content/letters.json', 'content/words.json', 'content/stories.json', ...course.sections.flatMap((s) => s.units).map((id) => `content/units/${id}.json`)]);
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then((res) => {
    if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(async () => (await caches.match(req, { ignoreSearch: true })) ?? (req.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
