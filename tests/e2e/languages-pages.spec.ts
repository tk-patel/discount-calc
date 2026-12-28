// The text pages in every language: translated, fitting, linked to one another and kept offline.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, resolve } from 'node:path';
import { collectProblems } from './problems';

const CODES = ['en', 'es', 'pt-BR', 'fr', 'de', 'hi', 'ja', 'zh-Hans', 'ar'];
const PAGES = ['help', 'stacked-discounts', 'sales-tax', 'bogo', 'privacy', '404'];
const base = (code: string) => (code === 'en' ? '/' : `/${code.toLowerCase()}/`);
const address = (code: string, page: string) =>
  page === '404' ? `${base(code)}404.html` : `${base(code)}${page}/`;

interface Receipt {
  lines: [string, string][];
  total: string;
}
const content = <T = Record<string, unknown>>(page: string, code: string) =>
  JSON.parse(readFileSync(`src/content/${page}/${code}.json`, 'utf8')) as T;

const strings = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : Object.values(value as object).flatMap(strings);

/** An amount as drawn: its digits, whatever the language writes round them. */
const digits = (text: string) => text.replace(/\D/g, '');

const receipts = (page: string, code: string) =>
  Object.values(content(page, code)).filter(
    (value): value is Receipt => !!value && typeof value === 'object' && 'lines' in value,
  );

/** Names and signs that stay in Latin letters on a page in another script. */
const KEPT =
  /^(Safari|Chrome|Android|iPhone|iPad|Tab|Enter|Backspace|Esc|GST|VAT|US|CA|CHF|INR|JPY|CNY|SAR|BOGO|Cookie|sales|tax|Sales|Tax)$/;

/** The page as the host answers: the nearest 404.html for what is not there. */
const root = resolve('dist');
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};
async function host() {
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url!, 'http://host').pathname);
    let file = join(root, path);
    let status = 200;
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) {
      status = 404;
      const parts = path.split('/').slice(1, -1);
      while (parts.length && !existsSync(join(root, ...parts, '404.html'))) parts.pop();
      file = join(root, ...parts, '404.html');
    }
    response.writeHead(status, {
      'content-type': TYPES[extname(file)] ?? 'text/plain',
      'cache-control': 'no-store',
    });
    response.end(readFileSync(file));
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    stop: async () => {
      if (!server.listening) return;
      server.closeAllConnections();
      await new Promise((done) => server.close(done));
    },
  };
}

/** What leaves the screen: the page itself, or anything on it. */
const overflow = (page: Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const found = [...document.querySelectorAll<HTMLElement>('.page *')]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        return box.width && (box.left < -0.5 || box.right > width + 0.5);
      })
      .map((el) => `${el.tagName} "${el.textContent!.trim().slice(0, 40)}"`);
    if (document.documentElement.scrollWidth > width) found.push('page scrolls sideways');
    return found;
  });

/** Each example row has its label and amount at opposite ends, or one under the other. */
const loose = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.example dl div')].flatMap((row) => {
      const all = row.getBoundingClientRect();
      const amount = row.querySelector('dd')!.getBoundingClientRect();
      const rtl = document.documentElement.dir === 'rtl';
      const gap = rtl ? amount.left - all.left : all.right - amount.right;
      return Math.abs(gap) > 1 ? [row.textContent!.trim()] : [];
    }),
  );

for (const code of CODES) {
  test.describe(code, () => {
    for (const name of PAGES) {
      test(`${name}: translated, fits, passes axe and links in its own language`, async ({ page }) => {
        const problems = collectProblems(page, [], ['error', 'warning']);
        const server = name === '404' ? await host() : null;
        const path = address(code, name);
        await page.setViewportSize({ width: 320, height: 568 });
        // The host answers an unknown address with the nearest 404.html.
        await page.goto(server ? `${server.url}${base(code)}404.html` : path);
        await page.evaluate(() => document.fonts.ready);

        await expect(page.locator('html')).toHaveAttribute('lang', code);
        await expect(page.locator('html')).toHaveAttribute('dir', code === 'ar' ? 'rtl' : 'ltr');
        await expect(page.locator('h1')).toHaveCount(1);

        // Both need the site's public address, which a build has only when it is told it.
        const site = process.env.PUBLIC_SITE_URL;
        const linked = await page
          .locator('link[rel="canonical"], link[rel="alternate"][hreflang]')
          .evaluateAll((links) =>
            links.map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')!]),
          );
        const full = (to: string) => new URL(to, site).href;
        expect(linked).toEqual(
          !site || name === '404'
            ? []
            : [
                [null, full(path)],
                ...CODES.map((other) => [other, full(address(other, name))]),
                ['x-default', full(`/${name}/`)],
              ],
        );

        const hrefs = await page.$$eval('.page a[href^="/"]', (links) =>
          links.map((link) => link.getAttribute('href')!),
        );
        expect(hrefs.length).toBeGreaterThan(5);
        for (const href of hrefs) {
          expect(href.startsWith(base(code)), href).toBe(true);
          if (code === 'en') expect(href).not.toMatch(/^\/(es|pt-br|fr|de|hi|ja|zh-hans|ar)\//);
        }

        // Nothing of the English is left: no whole text of it, and in other scripts no Latin word.
        const text = (await page.locator('.page').innerText()).replace(/\p{Cf}/gu, '');
        if (code !== 'en') {
          const own = new Set([...strings(content(name, code)), ...strings(content('common', code))]);
          const left = [...strings(content(name, 'en')), ...strings(content('common', 'en'))].filter(
            (value) => /[a-z]{4}.* /i.test(value) && !own.has(value) && text.includes(value),
          );
          expect(left).toEqual([]);
        }
        if (['hi', 'ja', 'zh-Hans', 'ar'].includes(code)) {
          const latin = (text.match(/\p{Script=Latin}{2,}/gu) ?? []).filter((word) => !KEPT.test(word));
          expect([...new Set(latin)]).toEqual([]);
        }

        // The examples hold the English page's sums.
        if (name !== '404') {
          const english = receipts(name, 'en');
          const own = receipts(name, code);
          expect(own.length).toBe(english.length);
          expect(own.map((r) => [...r.lines.map((l) => digits(l[1])), digits(r.total)])).toEqual(
            english.map((r) => [...r.lines.map((l) => digits(l[1])), digits(r.total)]),
          );
        }

        for (const width of [320, 375]) {
          await page.setViewportSize({ width, height: 667 });
          for (const extra of [0, 1, 2]) {
            await page.evaluate((extra) => {
              const sheet = new CSSStyleSheet();
              if (extra) sheet.replaceSync(`.page * { letter-spacing: ${extra}px; }`);
              document.adoptedStyleSheets = [sheet];
            }, extra);
            expect(await overflow(page), `${width} +${extra}px`).toEqual([]);
            expect(await loose(page), `${width} +${extra}px`).toEqual([]);
          }
        }
        await page.evaluate(() => (document.adoptedStyleSheets = []));

        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(violations).toEqual([]);
        expect(problems).toEqual([]);
        await server?.stop();
      });
    }

    test('the calculator in a page shows the numbers the text does', async ({ page }) => {
      const problems = collectProblems(page, [], ['error', 'warning']);
      await page.setViewportSize({ width: 1024, height: 768 });
      for (const [name, which] of [
        ['stacked-discounts', 'example'],
        ['sales-tax', 'added'],
        ['bogo', 'half'],
      ] as const) {
        await page.goto(address(code, name));
        await page.locator('[data-embed]').first().scrollIntoViewIfNeeded();
        const total = page.locator('[data-embed] .pay input').first();
        await expect(total).toBeVisible();
        const written = content<Record<string, Receipt>>(name, code)[which]!.total;
        expect(digits(await total.inputValue()), name).toBe(digits(written));
      }
      expect(problems).toEqual([]);
    });

    test('an unknown address and every page work offline once it is in use', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'Playwright WebKit drops the worker with the server');
      // The unknown address is meant to arrive with status 404.
      const problems = collectProblems(
        page,
        [],
        ['error', 'warning'],
        (message) => page.url().includes('no-such-page') && /404/.test(message),
      );
      const server = await host();
      await page.goto(`${server.url}${address(code, 'help')}`);
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await page.reload();
      // The language's own files are fetched after the first page it serves.
      await expect
        .poll(() =>
          page.evaluate(
            async (path) => !!(await caches.match(path, { ignoreVary: true })),
            address(code, 'privacy'),
          ),
        )
        .toBe(true);
      await server.stop();
      for (const name of PAGES.slice(0, -1)) {
        await page.goto(`${server.url}${address(code, name)}`);
        await expect(page.locator('html')).toHaveAttribute('lang', code);
        await expect(page.locator('h1')).toBeVisible();
      }
      await page.goto(`${server.url}${base(code)}no-such-page/`);
      await expect(page.locator('h1')).toHaveText(content<{ title: string }>('404', code).title);
      expect(problems).toEqual([]);
    });
  });
}

/** The currencies of the check, with the sign Arabic draws for each. */
const SIGNS = [
  ['SAR', 'ر.س.'],
  ['AED', 'د.إ.'],
  ['EGP', 'E£'],
  ['USD', 'US$'],
  ['EUR', '€'],
  ['BRL', 'R$'],
] as const;

/**
 * Where the characters are drawn, which is what a string cannot show: each sign in its own order,
 * and on the far side of its number as Arabic is read, so to the left of it.
 */
const drawn = (page: Page, selector: string, sign: string) =>
  page.evaluate(
    ([selector, sign]) => {
      const found: string[] = [];
      let seen = 0;
      for (const root of document.querySelectorAll(selector)) {
        const chars: { c: string; box: DOMRect }[] = [];
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const text = node.textContent!;
          for (let i = 0; i < text.length; i++) {
            if (/\p{Cf}/u.test(text[i]!)) continue;
            const range = document.createRange();
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            chars.push({ c: text[i]!, box: range.getBoundingClientRect() });
          }
        }
        const text = chars.map((char) => char.c).join('');
        for (let at = text.indexOf(sign); at >= 0; at = text.indexOf(sign, at + 1)) {
          const own = chars.slice(at, at + sign.length).filter((char) => char.box.width);
          if (!own.length) continue;
          seen++;
          const arabic = /[\u0600-\u06ff]/.test(sign);
          const xs = own.map((char) => char.box.left + char.box.width / 2);
          if (xs.some((x, i) => i && (arabic ? x >= xs[i - 1]! : x <= xs[i - 1]!))) {
            found.push(`sign out of order in "${text}"`);
          }
          // The number written just before it, if there is one.
          const number = /\d(?:[\d.,]*\d)?[ \u00a0]?$/.exec(text.slice(0, at));
          if (!number) continue;
          const figures = chars.slice(number.index, at).filter((char) => /\d/.test(char.c));
          const line = figures.filter((char) => Math.abs(char.box.top - own[0]!.box.top) < 8);
          if (line.some((char) => char.box.left < Math.max(...own.map((o) => o.box.right)) - 1)) {
            found.push(`sign on the wrong side in "${text}"`);
          }
        }
      }
      return { seen, found };
    },
    [selector, sign] as const,
  );

test.describe('a currency sign in Arabic', () => {
  test.use({ locale: 'ar-SA', timezoneId: 'Asia/Riyadh' });

  for (const [currency, sign] of SIGNS) {
    test(`${currency} is drawn in its own order everywhere`, async ({ page }) => {
      const problems = collectProblems(page, [], ['error', 'warning']);
      const right = async (selector: string) => {
        const result = await drawn(page, selector, sign);
        expect(result.found, selector).toEqual([]);
        expect(result.seen, selector).toBeGreaterThan(0);
      };
      await page.setViewportSize({ width: 390, height: 740 });
      await page.goto(`/ar/#v=1&c=${currency}&p=80&d=30p`);
      await expect(page.locator('.app[data-ready]')).toBeVisible();
      for (const selector of ['.lines', '.pay .sizer', '.under .save', '.keys']) await right(selector);
      await page.locator('.bar button').last().tap();
      await page.getByRole('dialog').locator('.row').first().tap();
      await right('.slip');
      await page.goto('about:blank');
      await page.goto(`/ar/#v=1&c=${currency}&p=80`);
      await expect(page.locator('.app[data-ready]')).toBeVisible();
      await page.locator('.bar button').first().tap();
      await page.getByRole('searchbox').fill(currency);
      await expect(page.getByRole('searchbox')).toHaveValue(currency);
      await right('.countries');
      expect(problems).toEqual([]);
    });
  }

  test('the text pages write amounts the same way', async ({ page }) => {
    for (const [name, signs] of [
      ['sales-tax', ['US$', '€']],
      ['bogo', ['US$']],
      ['stacked-discounts', ['US$']],
    ] as const) {
      await page.goto(`/ar/${name}/`);
      await page.evaluate(() => document.fonts.ready);
      for (const sign of signs) {
        const result = await drawn(page, '.page-paper', sign);
        expect(result.found, name).toEqual([]);
        expect(result.seen, name).toBeGreaterThan(0);
      }
    }
  });
});
