// The service worker. scripts/build-sw.mjs fills in the two constants and writes dist/sw.js.
// No skipWaiting: a new version waits until every page of the old one has closed, so nothing
// changes under a calculation in progress and open tabs keep their own assets.

/* global __PRECACHE__ */
const CACHE = 'dc-__VERSION__';
const PRECACHE = __PRECACHE__;
const NOT_FOUND = '/404.html';

/** A response fit to be cached and later served to a navigation. */
async function download(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  // Some hosts answer /404.html itself with status 404.
  if (!response.ok && !(url === NOT_FOUND && response.status === 404)) {
    throw new Error(`${response.status} ${url}`);
  }
  // The body is read here: unread bodies hold the connections the remaining files are waiting for.
  // Rebuilding also drops the "redirected" mark, which a navigation may not be answered with (hosts
  // redirect /404.html).
  return new Response(await response.blob(), { headers: response.headers });
}

async function install() {
  // Everything is fetched before anything is stored: one failure keeps the old version.
  const responses = await Promise.all(PRECACHE.map(download));
  // After a rollback this can be the version still in use, whose cache must survive a failure.
  const existed = await caches.has(CACHE);
  try {
    const cache = await caches.open(CACHE);
    await Promise.all(responses.map((response, i) => cache.put(PRECACHE[i], response)));
  } catch (error) {
    if (!existed) await caches.delete(CACHE);
    throw error;
  }
}

async function activate() {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name.startsWith('dc-') && name !== CACHE).map((n) => caches.delete(n)),
  );
  // So the page from the very first visit is served from the cache too.
  await self.clients.claim();
}

async function respond(request, url) {
  const cache = await caches.open(CACHE);
  const find = (path) => cache.match(path, { ignoreVary: true });
  const path = url.pathname;
  const hit = await find(path);
  if (hit) return hit;

  // "/help" and "/help/index.html" are "/help/", as they are on the host.
  const page = path.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
  if (request.mode === 'navigate' && page !== path && (await find(page))) {
    return Response.redirect(url.origin + page + url.search, 301);
  }

  try {
    return await fetch(request);
  } catch (error) {
    const missing = request.mode === 'navigate' && (await find(NOT_FOUND));
    if (!missing) throw error;
    return new Response(missing.body, { status: 404, headers: missing.headers });
  }
}

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(activate()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // If the cache itself fails, the network still works.
  event.respondWith(respond(request, url).catch(() => fetch(request)));
});
