/* ===== Kadence service worker · offline app shell ===== */
/* strategy:
   - same-origin navigation (index.html): network-first → fresh builds land instantly, cache as offline fallback
   - same-origin static assets (css/js/img/manifest): stale-while-revalidate → instant loads, refresh in background
   - EVERYTHING else (supabase api, auth, cdns): untouched — cloud traffic is never cached or altered      */
const CACHE = 'kadence-v3.5.8';
const SHELL = [
  './', './index.html',
  './css/style.css', './css/fonts.css', './css/fonts/jb400.ttf', './css/fonts/jb500.ttf', './css/fonts/jb700.ttf', './css/fonts/jb800.ttf',
  './js/app.js', './js/cloud.js', './js/vendor/supabase.min.js',
  './img/rain.jpg', './img/icon-192.png', './img/icon-512.png', './img/icon-maskable-512.png',
  './manifest.webmanifest'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if(e.request.method !== 'GET' || url.origin !== location.origin) return; /* never touch cross-origin (supabase · esm.sh) */
  if(e.request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname === '/'){
    /* network-first: updates arrive immediately, cache only as offline fallback */
    e.respondWith(
      fetch(e.request)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
          return res;
        })
        .catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }
  /* stale-while-revalidate: instant from cache, quietly refresh for next time */
  e.respondWith(
    caches.match(e.request).then(hit => {
      const fresh = fetch(e.request).then(res => {
        if(res.ok){
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || fresh;
    })
  );
});
