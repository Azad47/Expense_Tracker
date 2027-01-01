// Lets Costopolis open without internet. Online, the newest version always wins.
// Expenses are not stored here: they stay in the browser's localStorage.
//
// All files are updated together, so nobody gets a mix of old and new ones.
// Add every file that index.html needs to FILES, or it will be missing offline.
const FILES = ['./', 'privacy.html', 'manifest.webmanifest', 'css/style.css',
  'js/data.js', 'js/icons.js', 'js/feedback.js', 'js/expenses.js', 'js/search.js', 'js/compare.js', 'js/bills.js', 'js/categories.js', 'js/budgets.js', 'js/calendar.js', 'js/backup.js', 'js/guide.js', 'js/install.js', 'js/city.js', 'js/app.js',
  'js/vendor/three.min.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'
].map(f => new URL(f, self.registration.scope).href);
const HOME = FILES[0];
const CACHE = 'costopolis-files';     // the version in use
const NEXT = 'costopolis-next';       // a newer version that arrived too late to use yet

// Downloads the whole set, or fails if any file is missing.
async function download() {
  const all = await Promise.all(FILES.map(f => fetch(f, {cache: 'no-cache'})));
  if (all.some(r => !r.ok || r.redirected)) throw new Error('Incomplete download');
  return all.map(r => {
    // GitHub Pages lets browsers reuse files for 10 minutes, which could pair an old
    // script with a new page. This makes them ask here every time instead.
    const headers = new Headers(r.headers);
    headers.set('Cache-Control', 'no-cache');
    headers.delete('Content-Encoding');
    headers.delete('Content-Length');
    return new Response(r.body, {status: r.status, headers});
  });
}
async function keep(name, all) {
  const cache = await caches.open(name);
  // HOME goes last: once it is there, the set is complete.
  for (let i = FILES.length - 1; i >= 0; i--) await cache.put(FILES[i], all[i].clone());
}
async function usePending() {
  const next = await caches.open(NEXT);
  const all = await Promise.all(FILES.map(f => next.match(f)));
  if (all.every(Boolean)) await keep(CACHE, all);
  await caches.delete(NEXT);
}

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(download().then(all => keep(CACHE, all)));
});
self.addEventListener('activate', e => {
  // Other sites on the same github.io address share this storage, so only touch our own.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('costopolis-') && k !== CACHE && k !== NEXT).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = e.request.url.split(/[?#]/)[0].replace(/\/index\.html$/, '/');
  if (e.request.method !== 'GET' || !FILES.includes(url)) return;
  if (url !== HOME) {
    e.respondWith(caches.match(url, {cacheName: CACHE}).then(saved => saved || fetch(e.request)));
    return;
  }
  // Opening the app: get the newest set, or after 3 seconds use the saved one.
  let late = false, finished;
  e.waitUntil(new Promise(done => { finished = done; }));
  e.respondWith((async () => {
    await usePending();
    const saved = await caches.match(HOME, {cacheName: CACHE});
    if (!saved) { finished(); return fetch(e.request); }
    const fresh = download().then(async all => {
      if (late) { await keep(NEXT, all); return saved; }
      await keep(CACHE, all);
      return all[0];
    }).catch(() => saved);
    fresh.then(finished);
    const slow = new Promise(done => setTimeout(() => { late = true; done(saved); }, 3000));
    return Promise.race([fresh, slow]);
  })());
});
