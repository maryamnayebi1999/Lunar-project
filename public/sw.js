const C = 'lunar-v18';

const CORE_ASSETS = [
  './',
  'index.html',
  'room.jpg',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png',
  'favicon-32.png',
  'favicon-16.png',
];

const MEDIA_ASSETS = [
  'audio/amb-rain.mp3',
  'audio/amb-wind.mp3',
  'audio/amb-fire.mp3',
  'audio/amb-cafe.mp3',
  'audio/amb-lofi.mp3',
  'audio/amb-purr.mp3',
  'scenes/study.jpg',
  'scenes/study-bg.jpg',
  'scenes/workspace.jpg',
  'scenes/library.jpg',
  'scenes/beauty.jpg',
  'scenes/rest.jpg',
  'art/focus-day.jpg',
  'art/focus-night.jpg',
  'art/library.jpg',
  'art/cinema.jpg',
  'art/beauty.jpg',
  'art/calendar.jpg',
  'art/journal.jpg',
  'art/universe.jpg',
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(C).then(async cache => {
      await Promise.allSettled(
        [...CORE_ASSETS, ...MEDIA_ASSETS].map(url =>
          fetch(url, { cache: 'reload' })
            .then(res => (res.ok ? cache.put(url, res) : undefined))
            .catch(() => {})
        )
      );
    })
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => clients.claim())
  );
});

function isStaticAsset(pathname) {
  return /\.(?:js|mjs|css|woff2?|ttf|png|jpe?g|webp|svg|ico|json|webmanifest|mp3|ogg|m4a|wav)$/i.test(pathname);
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (
    u.origin !== location.origin ||
    u.pathname.startsWith('/api/') ||
    u.pathname.startsWith('/@vite/') ||
    u.pathname.startsWith('/src/') ||
    u.pathname.startsWith('/node_modules/')
  ) return;

  // Handle byte-range requests for cached local audio safely (needed on Safari/iOS)
  if (r.headers.has('range') && /\/audio\/amb-[a-z]+\.mp3$/i.test(u.pathname)) {
    e.respondWith(
      caches.open(C).then(async cache => {
        const cached = await cache.match(u.pathname) || await cache.match(r.url);
        if (!cached) return fetch(r);
        const buf = await cached.arrayBuffer();
        const range = r.headers.get('range') || '';
        const m = range.match(/bytes=(\d+)-(\d*)/);
        if (!m) return new Response(buf, { status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes' } });
        const start = Number(m[1]);
        const end = m[2] ? Math.min(Number(m[2]), buf.byteLength - 1) : buf.byteLength - 1;
        const slice = buf.slice(start, end + 1);
        return new Response(slice, {
          status: 206,
          statusText: 'Partial Content',
          headers: {
            'Content-Type': 'audio/mpeg',
            'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`,
            'Content-Length': String(slice.byteLength),
            'Accept-Ranges': 'bytes',
          },
        });
      }).catch(() => fetch(r))
    );
    return;
  }

  if (r.mode === 'navigate') {
    // Network-first for HTML shell with instant offline fallback
    e.respondWith(
      fetch(r, { cache: 'no-cache' })
        .then(res => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(C).then(c => {
              c.put('./', copy.clone());
              c.put(r, copy);
            });
          }
          return res;
        })
        .catch(() => caches.match(r).then(m => m || caches.match('./') || caches.match('index.html')))
    );
    return;
  }

  if (isStaticAsset(u.pathname)) {
    // Cache-first with background refresh for hashed JS/CSS, images, fonts, and nature audio
    e.respondWith(
      caches.open(C).then(async cache => {
        const cached = await cache.match(r, { ignoreSearch: false });
        const netPromise = fetch(r)
          .then(res => {
            if (res.ok && res.type === 'basic') {
              cache.put(r, res.clone());
            }
            return res;
          })
          .catch(() => null);
        if (cached) {
          // Refresh immutable bundles isn't necessary; refresh others quietly
          if (!/\/assets\/.+-[A-Za-z0-9_-]{8}\.(?:js|css)$/.test(u.pathname)) {
            e.waitUntil(netPromise);
          }
          return cached;
        }
        const fresh = await netPromise;
        return fresh || new Response('', { status: 504, statusText: 'Offline' });
      })
    );
  }
});
