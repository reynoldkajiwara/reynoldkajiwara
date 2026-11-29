/*
 * Aʻo service worker. Plain site only (dist/index.html registers it; the claude.ai artifact never does).
 *
 *   - The app shell (index.html, app.js, app.css, content.json, the manifest and the icons) is
 *     precached on install into a cache named for this build. scripts/build-pages.mjs replaces
 *     __AO_VERSION__ below with the content version plus a hash of app.js and app.css, so every
 *     new build is a new worker, and the old caches are deleted when it activates.
 *   - Same-origin shell files: stale-while-revalidate (answer from the cache, refresh it behind).
 *   - Page loads (navigations) are answered with the cached index.html, so the app opens offline.
 *   - Google Fonts (the stylesheet and the font files): cache-first, kept across versions.
 *   - Anything else from another origin is never touched or cached.
 *   - Films (films/*) are never precached, cached or answered here: they go straight to the network,
 *     so Range requests (which iOS Safari needs for video) reach the host untouched. Offline, the
 *     film card says it needs a connection.
 *
 * The new worker waits until the page asks it to take over (the "A new version is ready" toast).
 */
const VERSION = '__AO_VERSION__';
const SHELL_CACHE = `ao-shell-${VERSION}`;
const FONT_CACHE = 'ao-fonts-v1';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

const SHELL = [
  './index.html',
  './app.js',
  './app.css',
  './content.json',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/favicon-32.png',
];

const scopeUrl = new URL(self.registration ? self.registration.scope : './', self.location.href);
const shellPaths = new Set(SHELL.map((p) => new URL(p, scopeUrl).pathname));
const indexUrl = new URL('./index.html', scopeUrl).href;
const filmsPath = new URL('./films/', scopeUrl).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      // cache: 'reload' skips the HTTP cache, so a new version never precaches an old file.
      Promise.all(SHELL.map((p) => cache.add(new Request(new URL(p, scopeUrl).href, { cache: 'reload' })))),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ao-') && k !== SHELL_CACHE && k !== FONT_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'skip-waiting') self.skipWaiting();
});

/** Answer from the cache when it has the file, and refresh the cached copy from the network either way. */
function staleWhileRevalidate(event, request, cacheKey) {
  const fromNetwork = caches.open(SHELL_CACHE).then((cache) =>
    fetch(request).then((res) => {
      if (res && res.ok && res.type === 'basic') return cache.put(cacheKey, res.clone()).then(() => res);
      return res;
    }),
  );
  event.waitUntil(fromNetwork.then(() => undefined, () => undefined));
  return caches.match(cacheKey, { cacheName: SHELL_CACHE }).then((hit) => hit || fromNetwork);
}

function cacheFirst(request) {
  return caches.open(FONT_CACHE).then((cache) =>
    cache.match(request).then(
      (hit) =>
        hit ||
        fetch(request).then((res) => {
          // Stylesheets linked without crossorigin come back opaque (status 0); fonts come back with CORS.
          if (res && (res.ok || res.type === 'opaque')) void cache.put(request, res.clone());
          return res;
        }),
    ),
  );
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Films: not ours to answer. Returning here leaves the request (and its Range header) to the browser.
  if (url.origin === self.location.origin && url.pathname.startsWith(filmsPath)) return;

  if (url.origin !== self.location.origin) {
    if (FONT_HOSTS.includes(url.hostname)) event.respondWith(cacheFirst(request));
    return; // every other origin: not ours to answer or keep
  }

  if (request.mode === 'navigate') {
    // The app routes by hash, so every page load is index.html.
    event.respondWith(
      staleWhileRevalidate(event, new Request(indexUrl, { cache: 'no-cache' }), indexUrl).catch(() =>
        caches.match(indexUrl, { cacheName: SHELL_CACHE }).then((hit) => hit || Response.error()),
      ),
    );
    return;
  }

  if (shellPaths.has(url.pathname) && !url.search) {
    event.respondWith(staleWhileRevalidate(event, request, new URL(url.pathname, url.origin).href));
  }
  // Anything else on this origin goes to the network as usual.
});
