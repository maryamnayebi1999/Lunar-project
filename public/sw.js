const C = 'lunar-v10';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(C).then(c => c.addAll([
      './',
      'room.jpg',
      'manifest.webmanifest',
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
      'apple-touch-icon.png',
      'favicon-32.png',
    ]).catch(() => {}))
  );
});
self.addEventListener('activate', e =>
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => clients.claim())
  )
);
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (
    u.origin !== location.origin ||
    u.pathname.startsWith('/api/') ||
    r.headers.has('range') ||
    /\.(mp3|ogg|m4a|wav|mp4|webm)$/i.test(u.pathname)
  ) return;
  e.respondWith(
    fetch(r, { cache: r.mode === 'navigate' ? 'no-cache' : 'default' })
      .then(res => {
        if (res.ok && res.type === 'basic') {
          const c = res.clone();
          caches.open(C).then(x => x.put(r, c));
        }
        return res;
      })
      .catch(() => caches.match(r).then(m => m || caches.match('./')))
  );
});
