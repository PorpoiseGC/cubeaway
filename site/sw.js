/*
 * Service worker: makes the site open and work with no connection, the same way as the cadets.site tools. tools/build-site.mjs puts `self.SITE = { version, files }` in front of this. The version changes whenever any file does, so the browser installs the new worker.
 *
 * Code, styles and data sit in a folder named after their contents, so a saved one is never out of date and an old page never gets new code.
 */
/* global self, caches */
const { version, files } = self.SITE, CACHE = `site-${version}`, SLOW = 4000, PAGES = { '/': '/', '/credits': '/credits' };

async function store(cache, href) { const r = await fetch(href, { cache: href.includes('/lib/') || href.startsWith('/app-') ? 'default' : 'no-cache' }); if (!r.ok || r.redirected) throw new Error(`${href}: ${r.status}`); await cache.put(href, r.clone()); return r; }

self.addEventListener('install', (e) => e.waitUntil((async () => { const cache = await caches.open(CACHE); await Promise.all(files.map(f => store(cache, f))); await self.skipWaiting(); })()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const n of await caches.keys()) if (n.startsWith('site-') && n !== CACHE) await caches.delete(n); await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') { if (PAGES[url.pathname]) e.respondWith(page(url.pathname)); } else if (files.includes(url.pathname)) e.respondWith(asset(url.pathname, e.request));
});
/** Network first, so an update shows up at once. The saved copy wins over an error or a connection that hangs. A fresh page is not saved here: it may belong to a newer version, whose own worker saves it with its files. */
async function page(path) { const cache = await caches.open(CACHE), saved = await cache.match(path), fresh = fetch(path, { cache: 'no-cache' }).then(r => { if (saved && (!r.ok || r.redirected)) throw new Error(r.status); return r; }); if (!saved) return fresh; return Promise.race([fresh.catch(() => saved), new Promise(r => setTimeout(() => r(saved), SLOW))]); }
async function asset(path, request) { return (await (await caches.open(CACHE)).match(path, { ignoreVary: true })) || fetch(request); }
