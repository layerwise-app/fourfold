// Offline after the first visit. `precache.json` lists the files of a build.
const version = new URL(location.href).searchParams.get('v') || 'dev';
const NAME = `fourfold-${version}`;
const PAGES = ['/', '/clothesline', '/practice', '/how'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(NAME);
      const files = await (await fetch('/precache.json', { cache: 'no-store' })).json();
      await cache.addAll([...PAGES, ...files].map((url) => new Request(url, { cache: 'reload' })));
      // The badge lives on another server; the page is fine without it.
      const badge = 'https://layerwise.app/powered-by.png';
      await fetch(badge, { mode: 'no-cors' }).then((r) => cache.put(badge, r)).catch(() => {});
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith('fourfold-') && name !== NAME) await caches.delete(name);
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (url.href === 'https://layerwise.app/powered-by.png') {
    event.respondWith(caches.match(request.url).then((hit) => hit || fetch(request)));
    return;
  }
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    // Fresh pages first. Offline, days open through the start page.
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(NAME);
        const hit = await cache.match(url.pathname);
        if (hit) return hit;
        return Response.redirect(`/?open=${encodeURIComponent(url.pathname)}`);
      })
    );
    return;
  }
  event.respondWith(
    caches.open(NAME).then(async (cache) => (await cache.match(url.pathname)) || fetch(request))
  );
});
