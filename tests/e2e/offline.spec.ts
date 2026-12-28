// PLAN.md section 8: everything but the first visit works without signal. Each test serves the
// built site from its own small server, so "offline" is real (the server is stopped) and an update
// is a second build put in its place.
import { expect, test as base, type Page } from '@playwright/test';
import { collectProblems } from './problems';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, resolve } from 'node:path';

const PAGES = ['/', '/help/', '/stacked-discounts/', '/sales-tax/', '/bogo/', '/privacy/'];

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

class Host {
  root = resolve('dist');
  broken = new Set<string>();
  url = '';
  private server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url!, 'http://host').pathname);
    let file = join(this.root, path);
    let status = 200;
    const send = (code: number, headers: Record<string, string>, body?: Buffer) => {
      // Nothing may come from the browser's own HTTP cache, or "offline" would prove nothing.
      response.writeHead(code, { 'cache-control': 'no-store', ...headers });
      response.end(body);
    };
    if (this.broken.has(path)) return send(500, {});
    // As Cloudflare Pages does, to prove a redirected answer is still usable.
    if (path === '/404.html') return send(308, { location: '/404' });
    if (path === '/404') file = join(this.root, '404.html');
    else if (existsSync(file) && statSync(file).isDirectory()) {
      if (!path.endsWith('/')) return send(301, { location: `${path}/` });
      file = join(file, 'index.html');
    }
    if (!existsSync(file)) {
      file = join(this.root, '404.html');
      status = 404;
    }
    send(status, { 'content-type': TYPES[extname(file)] ?? 'text/plain' }, readFileSync(file));
  });

  async start() {
    await new Promise<void>((done) => this.server.listen(0, '127.0.0.1', done));
    this.url = `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }

  async stop() {
    if (!this.server.listening) return;
    this.server.closeAllConnections();
    await new Promise((done) => this.server.close(done));
  }
}

const test = base.extend<{ host: Host }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright needs the braces
  host: async ({}, use) => {
    const host = new Host();
    await host.start();
    await use(host);
    await host.stop();
  },
});

/** A copy of the site that differs in every page and in one hashed asset. */
function build(name: 'a' | 'b', folder: string): string {
  cpSync('dist', folder, { recursive: true });
  for (const file of [...PAGES.map((path) => `${path}index.html`), '/404.html']) {
    const html = readFileSync(join(folder, file), 'utf8');
    writeFileSync(join(folder, file), html.replace('<body', `<body data-build="${name}"`));
  }
  writeFileSync(join(folder, '_astro', `marker.${name}.js`), `// build ${name}\n`);
  execFileSync(process.execPath, ['scripts/build-sw.mjs', folder]);
  return folder;
}

/** Registers the worker (as the app does) and waits until it is serving this page. */
async function install(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
    await navigator.serviceWorker.ready;
  });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
}

/** Asks for a new version and waits for the attempt to finish. */
function update(page: Page) {
  return page.evaluate(async () => {
    const registration = (await navigator.serviceWorker.getRegistration())!;
    await registration.update();
    const worker = registration.installing;
    if (worker) {
      await new Promise<void>((done) => {
        const check = () => !['installing'].includes(worker.state) && done();
        worker.addEventListener('statechange', check);
        check();
      });
    }
    return { waiting: !!registration.waiting, state: worker?.state };
  });
}

const cacheNames = (page: Page) => page.evaluate(() => caches.keys());
const shownBuild = (page: Page) => page.locator('body').getAttribute('data-build');

function problems(page: Page) {
  const found = collectProblems(page);
  page.on('requestfailed', (request) => found.push(`failed: ${request.url()}`));
  page.on('dialog', (dialog) => {
    found.push(`dialog: ${dialog.message()}`);
    void dialog.dismiss();
  });
  return found;
}

// No install() here: the site has to do this itself, whichever page is visited first.
for (const path of ['/', '/bogo/']) {
  test(`a first visit to ${path} is enough to work offline`, async ({ page, host }) => {
    await page.goto(host.url + path);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await host.stop();
    for (const other of PAGES) {
      expect((await page.goto(host.url + other))?.status(), other).toBe(200);
    }
  });
}

test('after one visit every page works with the server gone', async ({ page, host }) => {
  await page.goto(host.url);
  await install(page);
  await host.stop();

  const found = problems(page);
  for (const path of PAGES) {
    const response = await page.goto(host.url + path);
    expect(response?.status(), path).toBe(200);
    expect(response?.fromServiceWorker(), path).toBe(true);
    await expect(page.locator('astro-island[ssr]'), `${path} hydrated`).toHaveCount(0);
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
  }
  expect(
    await page.evaluate(async () => (await document.fonts.load('16px "Martian Mono"')).length),
  ).toBeGreaterThan(0);
  for (const path of ['/manifest.webmanifest', '/icons/icon-192.png', '/favicon.svg']) {
    expect(await page.evaluate(async (p) => (await fetch(p)).ok, path), path).toBe(true);
  }
  expect(found).toEqual([]);
});

test('the calculator opens a shared link and works it out with the server gone', async ({
  page,
  host,
}) => {
  await page.goto(`${host.url}/help/`);
  await install(page);
  await host.stop();
  const found = problems(page);
  await page.goto(`${host.url}/#v=1&c=USD&p=80&d=30p,20p&t=8.25a`);
  await expect(page.locator('.total input')).toHaveValue('$48.50');
  expect(found).toEqual([]);
});

test('offline, odd forms of an address still land on the right page', async ({ page, host }) => {
  await page.goto(host.url);
  await install(page);
  await host.stop();

  for (const [from, to] of [
    ['/help', '/help/'],
    ['/help/index.html', '/help/'],
    ['/index.html', '/'],
    ['/bogo?ref=a#top', '/bogo/?ref=a#top'],
    ['/?ref=a', '/?ref=a'],
  ]) {
    const response = await page.goto(host.url + from);
    expect(response?.status(), from).toBe(200);
    expect(page.url(), from).toBe(host.url + to);
  }

  const missing = await page.goto(`${host.url}/no-such-page/`);
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('other methods and other origins are left alone', async ({ page, host }) => {
  await page.goto(host.url);
  await install(page);
  await host.stop();
  const post = await page.evaluate(() =>
    fetch('/help/', { method: 'POST' }).then(
      () => 'answered',
      () => 'failed',
    ),
  );
  expect(post).toBe('failed');
});

test('a new version waits for the next launch', async ({ context, host }, testInfo) => {
  const first = build('a', testInfo.outputPath('a'));
  const second = build('b', testInfo.outputPath('b'));
  host.root = first;

  const page = await context.newPage();
  await page.goto(host.url);
  await install(page);
  await page.evaluate(() => localStorage.setItem('kept', 'yes'));
  const [oldCache] = await cacheNames(page);

  host.root = second;
  expect(await update(page)).toMatchObject({ waiting: true });

  // The open page, and even a reload of it, stay on the old version with its old assets.
  expect(await shownBuild(page)).toBe('a');
  expect(await page.evaluate(async () => (await fetch('/_astro/marker.a.js')).ok)).toBe(true);
  await page.reload();
  expect(await shownBuild(page)).toBe('a');
  await page.goto(`${host.url}/help/`);
  expect(await shownBuild(page)).toBe('a');
  expect(await cacheNames(page)).toHaveLength(2);

  await page.close();
  const next = await context.newPage();
  await next.goto(host.url);
  expect(await shownBuild(next)).toBe('b');
  expect(await next.evaluate(() => localStorage.getItem('kept'))).toBe('yes');
  await expect.poll(() => cacheNames(next)).toHaveLength(1);
  expect((await cacheNames(next))[0]).not.toBe(oldCache);

  await host.stop();
  await next.reload();
  expect(await shownBuild(next)).toBe('b');
});

test('a partial install leaves the old version working', async ({ context, host }, testInfo) => {
  host.root = build('a', testInfo.outputPath('a'));
  const page = await context.newPage();
  await page.goto(host.url);
  await install(page);
  const before = await cacheNames(page);

  host.root = build('b', testInfo.outputPath('b'));
  host.broken.add('/privacy/');
  expect(await update(page)).toEqual({ waiting: false, state: 'redundant' });
  expect(await cacheNames(page)).toEqual(before);

  await page.close();
  await host.stop();
  const next = await context.newPage();
  for (const path of PAGES) {
    await next.goto(host.url + path);
    expect(await shownBuild(next), path).toBe('a');
  }
});

test('a failed first install stores nothing, and the site still works', async ({ page, host }) => {
  host.broken.add('/fonts/martian-mono.woff2');
  await page.goto(host.url);
  const state = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.register('/sw.js');
    const worker = registration.installing!;
    await new Promise<void>((done) => {
      const check = () => worker.state === 'redundant' && done();
      worker.addEventListener('statechange', check);
      check();
    });
    return worker.state;
  });
  expect(state).toBe('redundant');
  expect(await cacheNames(page)).toEqual([]);
  expect((await page.goto(`${host.url}/help/`))?.status()).toBe(200);
});

test('hostile links are harmless', async ({ page, host }) => {
  const found = problems(page);
  for (const hash of [
    '#v=1&c=USD&p=<img src=x onerror=alert(1)>',
    '#v=1&c=USD&p=80&d=%3Cscript%3Ealert(1)%3C/script%3E',
    '#v=1&c=USD&__proto__=1&constructor=2&p=1',
    `#v=1&c=USD&p=${'9'.repeat(100_000)}`,
    `#v=1&c=USD&d=${'30p,'.repeat(10_000)}&q=99999999999999999999`,
    '#v=1&c=%&p=%E0%A4%A',
  ]) {
    await page.goto('about:blank');
    await page.goto(`${host.url}/${hash}`);
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    await expect(page).toHaveTitle(/Discount Calculator/);
    await expect(page.locator('script:not([type]) img, img[src="x"]')).toHaveCount(0);
  }
  expect(found).toEqual([]);
});

// ---------------------------------------------------------------- languages

const controlled = (page: Page) =>
  expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

/** The other languages' pages the worker holds. */
const kept = (page: Page) =>
  page.evaluate(async () => {
    const found: string[] = [];
    for (const name of await caches.keys()) {
      for (const request of await (await caches.open(name)).keys()) {
        const { pathname } = new URL(request.url);
        if (/^\/(es|pt-br|fr|de|hi|ja|zh-hans|ar)\/$/.test(pathname)) found.push(pathname);
      }
    }
    return found.sort();
  });

const ready = (page: Page) => expect(page.locator('.app[data-ready]')).toBeVisible();

async function choose(page: Page, row: string, code: string) {
  await page.locator('.bar button').last().tap();
  await page.getByRole('dialog').getByRole('button', { name: row }).tap();
  await page.getByRole('dialog').locator(`.row:has([lang="${code}"])`).tap();
}

for (const code of ['es', 'pt-BR', 'fr', 'de', 'hi', 'ja', 'zh-Hans', 'ar']) {
  test(`one visit in ${code} is enough to work offline`, async ({ page, host }) => {
    const found = problems(page);
    const path = `/${code.toLowerCase()}/`;
    await page.goto(host.url + path);
    await controlled(page);
    await expect.poll(() => kept(page)).toEqual([path]);
    await host.stop();
    for (const other of [path, ...PAGES.slice(1)]) {
      expect((await page.goto(host.url + other))?.status(), other).toBe(200);
    }
    await page.goto(`${host.url}${path}#v=1&c=USD&p=80&d=30p`);
    await ready(page);
    await expect(page.locator('html')).toHaveAttribute('lang', code);
    // The sheets came with it.
    await page.locator('.bar button').last().tap();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(found).toEqual([]);
  });
}

test('a language switched to online works offline too, and no other is fetched', async ({ page, host }) => {
  await page.goto(host.url);
  await controlled(page);
  expect(await kept(page)).toEqual([]);
  await ready(page);
  await choose(page, 'Language', 'ja');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect.poll(() => kept(page)).toEqual(['/ja/']);
  await host.stop();
  await page.reload();
  await ready(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
});

test('offline, a language never opened leads to English and says why', async ({ page, host }) => {
  await page.goto(host.url);
  await controlled(page);
  await ready(page);
  await page.locator('.bar button').last().tap();
  await page.getByRole('dialog').getByRole('button', { name: 'Language' }).tap();
  await expect(page.getByRole('dialog').locator('[lang="de"]')).toBeVisible();
  await host.stop();
  await page.getByRole('dialog').locator('.row:has([lang="de"])').tap();
  await expect(page.getByRole('dialog').getByRole('status')).not.toBeEmpty();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.goto(`${host.url}/de/`);
  await ready(page);
  expect(new URL(page.url()).pathname).toBe('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('a new version brings the languages in use with it', async ({ context, host }, testInfo) => {
  const first = build('a', testInfo.outputPath('a'));
  const second = build('b', testInfo.outputPath('b'));
  host.root = first;
  const page = await context.newPage();
  await page.goto(`${host.url}/fr/`);
  await controlled(page);
  await expect.poll(() => kept(page)).toEqual(['/fr/']);

  host.root = second;
  expect(await update(page)).toMatchObject({ waiting: true });
  await page.close();
  const next = await context.newPage();
  await next.goto(`${host.url}/fr/`);
  await expect.poll(() => cacheNames(next)).toHaveLength(1);
  expect(await kept(next)).toEqual(['/fr/']);
  await host.stop();
  await next.reload();
  await ready(next);
});
