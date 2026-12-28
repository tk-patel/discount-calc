// The service worker. scripts/build-sw.mjs fills in the two constants and writes dist/sw.js.
// No skipWaiting: a new version waits until every page of the old one has closed, so nothing
// changes under a calculation in progress and open tabs keep their own assets.

/* global __PRECACHE__, __LANGS__ */
const CACHE = 'dc-__VERSION__';
const PRECACHE = __PRECACHE__;
// The other languages' own files, kept only once a language is in use: pairs of the folders' names
// and the files each of them has.
const LANGS = __LANGS__;

/** A response fit to be cached and later served to a navigation. */
async function download(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  // Some hosts answer a 404.html itself with status 404.
  if (!response.ok && !(url.endsWith('404.html') && response.status === 404)) {
    throw new Error(url);
  }
  // The body is read here: unread bodies hold the connections the remaining files are waiting for.
  // Rebuilding also drops the "redirected" mark, which a navigation may not be answered with (hosts
  // redirect /404.html).
  return new Response(await response.blob(), { headers: response.headers });
}

/** "es" for any address under /es/. */
const folder = (url) => url.split('/')[3];
const filesOf = (name) =>
  LANGS.flatMap(([names, files]) =>
    names.split(' ').includes(name) ? files.map((file) => file.replace('*', name)) : [],
  );

/** The languages open in a window now, and those an earlier version kept. */
async function inUse() {
  const requests = await self.clients.matchAll({ includeUncontrolled: true });
  for (const name of await caches.keys()) {
    if (name.startsWith('dc-')) requests.push(...(await (await caches.open(name)).keys()));
  }
  return new Set(requests.map((request) => folder(request.url)));
}

/**
 * A language switched to after the worker was installed. Nothing is stored unless its calculator
 * page is of this version: every file it names is already here.
 */
async function keep(cache, name) {
  const urls = filesOf(name);
  const responses = await Promise.all(urls.map(download));
  const html = await responses[0].clone().text();
  for (const asset of html.match(/\/_astro\/[^"]+/g) || []) {
    if (!(await cache.match(asset, { ignoreVary: true }))) return;
  }
  await Promise.all(responses.map((response, i) => cache.put(urls[i], response)));
}

async function install() {
  const urls = [...PRECACHE, ...[...(await inUse())].flatMap(filesOf)];
  // Everything is fetched before anything is stored: one failure keeps the old version.
  const responses = await Promise.all(urls.map(download));
  // After a rollback this can be the version still in use, whose cache must survive a failure.
  const existed = await caches.has(CACHE);
  try {
    const cache = await caches.open(CACHE);
    await Promise.all(responses.map((response, i) => cache.put(urls[i], response)));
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

async function respond(event, url) {
  const { request } = event;
  const cache = await caches.open(CACHE);
  const find = (path) => cache.match(path, { ignoreVary: true });
  const path = url.pathname;
  const name = folder(url.href);
  const navigating = request.mode === 'navigate';
  const root = filesOf(name)[0];
  if (root && navigating && !(await find(root))) {
    // Offline or half there, the next visit tries again.
    event.waitUntil(keep(cache, name).catch(() => {}));
  }
  const hit = await find(path);
  if (hit) return hit;

  // "/help" and "/help/index.html" are "/help/", as they are on the host.
  const page = path.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
  if (navigating && page !== path && (await find(page))) {
    return Response.redirect(url.origin + page + url.search, 301);
  }

  try {
    return await fetch(request);
  } catch (error) {
    if (!navigating) throw error;
    // A language never kept: English, and "/" is told not to send the visitor back.
    if (root && !(await find(root))) return Response.redirect(`${url.origin}/?lang=en`);
    const missing = (root && (await find(`/${name}/404.html`))) || (await find('/404.html'));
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
  event.respondWith(respond(event, url).catch(() => fetch(request)));
});
