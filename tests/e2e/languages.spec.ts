// PLAN.md v1.1: every language on its own page, chosen for the visitor, with nothing left in
// English, nothing cut off and nothing on top of anything else.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Browser, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { measure, pages } from '../../scripts/check-size.mjs';
import { test } from './problems';

type Table = Record<string, string>;
const table = (code: string) =>
  JSON.parse(readFileSync(`src/i18n/${code}.json`, 'utf8')) as Table;
const EN = table('en');

/** "$80, 30% off" in each language's own money, typed as that currency is typed. */
const LANGUAGES = [
  { code: 'en', path: '/', locale: 'en-US', zone: 'America/New_York', currency: 'USD', price: '80', pays: '$56.00' },
  { code: 'es', path: '/es/', locale: 'es-ES', zone: 'Europe/Madrid', currency: 'EUR', price: '80', pays: '56,00 €' },
  { code: 'pt-BR', path: '/pt-br/', locale: 'pt-BR', zone: 'America/Sao_Paulo', currency: 'BRL', price: '80', pays: 'R$ 56,00' },
  { code: 'fr', path: '/fr/', locale: 'fr-FR', zone: 'Europe/Paris', currency: 'EUR', price: '80', pays: '56,00 €' },
  { code: 'de', path: '/de/', locale: 'de-DE', zone: 'Europe/Berlin', currency: 'EUR', price: '80', pays: '56,00 €' },
  { code: 'hi', path: '/hi/', locale: 'hi-IN', zone: 'Asia/Kolkata', currency: 'INR', price: '8000', pays: '₹5,600.00' },
  { code: 'ja', path: '/ja/', locale: 'ja-JP', zone: 'Asia/Tokyo', currency: 'JPY', price: '8000', pays: '￥5,600' },
  { code: 'zh-Hans', path: '/zh-hans/', locale: 'zh-CN', zone: 'Asia/Shanghai', currency: 'CNY', price: '80', pays: '¥56.00' },
  { code: 'ar', path: '/ar/', locale: 'ar-SA', zone: 'Asia/Riyadh', currency: 'SAR', price: '80', pays: '56.00 ر.س.' },
] as const;
type Entry = (typeof LANGUAGES)[number];

const plain = (text: string) => text.replace(/\p{Cf}/gu, '').replace(/\s/g, ' ');

async function open(page: Page, path: string) {
  await page.goto('about:blank');
  await page.goto(path);
  await expect(page.locator('.app[data-ready]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const key = (page: Page, name: string) =>
  page.locator('.keys button').getByText(name, { exact: true }).tap();
const dialog = (page: Page) => page.getByRole('dialog');
const total = (page: Page) => page.locator('.pay input');
const menu = (page: Page) => page.locator('.bar button').last().tap();
const chip = (page: Page, text: string) =>
  page.locator('.chips button').filter({ hasText: new RegExp(`^\\p{Cf}*${text}[\\p{Cf}\\s]*[%٪]?\\p{Cf}*$`, 'u') }).tap();

const receipt = (entry: Entry, rest = '') =>
  `${entry.path}#v=1&c=${entry.currency}&p=${entry.price}${rest}`;

/** Whatever on the screen is still in English, or is a key where its words should be. */
async function english(page: Page, words: Table) {
  const text = await page.evaluate(() => {
    const app = document.querySelector<HTMLElement>('.app')!;
    const spoken = [...app.querySelectorAll('[aria-label], [placeholder]')].map(
      (el) => `${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('placeholder') ?? ''}`,
    );
    return `${app.innerText}\n${spoken.join('\n')}\n${document.title}`;
  });
  const all = Object.values(words).join('\n');
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const found = Object.keys(EN).filter((name) => text.includes(name));
  if (words === EN) return found;
  for (const [name, value] of Object.entries(EN)) {
    if (words[name] === value) continue;
    for (const part of value.split(/\{\w+\}/).map((piece) => piece.trim())) {
      if (part.length < 4 || !/[a-z]/i.test(part) || all.includes(part)) continue;
      if (new RegExp(`(?<![\\p{L}])${escape(part)}(?![\\p{L}])`, 'u').test(text)) found.push(part);
    }
  }
  return found;
}

/** What overlaps, leaves the screen or is cut off. */
function faults(page: Page) {
  return page.evaluate(async () => {
    // A sheet still sliding up is off the screen for a moment. The caret blinks for ever.
    const moving = document.getAnimations().filter((a) => a.effect!.getTiming().iterations !== Infinity);
    await Promise.all(moving.map((a) => a.finished.catch(() => {})));
    const found: string[] = [];
    const sheet = document.querySelector('.app .sheet');
    const root = sheet ?? document.querySelector('.app')!;
    const name = (el: Element) => `${el.className} "${el.textContent!.trim().slice(0, 30)}"`;
    if (document.documentElement.scrollWidth > innerWidth) found.push('page scrolls sideways');
    if (document.documentElement.scrollHeight > innerHeight) found.push('page scrolls down');
    const apart = (elements: Element[]) => {
      const boxes = elements.map((element) => {
        const range = document.createRange();
        // The total's own box: its digits' text boxes are taller than its line of them. A label's
        // box clips it, so that is what can collide.
        if (element.matches('.pay b, button, .row > span:first-child')) return { element, box: element.getBoundingClientRect() };
        range.selectNodeContents(element.matches('.pay > span') ? element.firstChild! : element);
        return { element, box: range.getBoundingClientRect() };
      });
      boxes.forEach(({ element, box }, i) => {
        for (const other of boxes.slice(i + 1)) {
          const x = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
          const y = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
          if (box.width && other.box.width && x > 0.5 && y > 0.5) {
            found.push(`${name(element)} over ${name(other.element)}`);
          }
        }
      });
    };
    for (const row of root.querySelectorAll('.row')) {
      const label = row.querySelector(':scope > span:first-child > span');
      const value = row.querySelector(':scope > span:last-child:not(:first-child)');
      if (label && value) apart([label.parentElement!, value]);
      const box = label?.getBoundingClientRect();
      const clip = label?.parentElement;
      // A label with a second part drops that part by design; its first must show whole.
      // Its own box, not the scroll height: a value's input is taller than the line by design.
      if (box && (box.width > clip!.clientWidth + 1 || (clip!.childElementCount === 1 && box.height > clip!.clientHeight + 1))) {
        found.push(`cut: ${name(row)}`);
      }
      // A first part may take two lines of the label's height, never three.
      if (box && clip!.childElementCount > 1 && box.height > clip!.clientHeight + 1) {
        found.push(`first part cut: ${name(row)}`);
      }
      if (box && clip!.childElementCount === 1 && box.height > row.getBoundingClientRect().height + 1) {
        found.push(`taller than its line: ${name(row)}`);
      }
    }
    apart([...root.querySelectorAll('.pay > span, .pay small, .pay b')]);
    apart([...root.querySelectorAll('.bar button, .adds button')]);
    for (const el of root.querySelectorAll('.bar button, .adds button, .keys button, .modes button, .do, .save, .note, .about, h2, .swap')) {
      if (el.clientHeight && el.scrollHeight > el.clientHeight + 1) found.push(`too tall: ${name(el)}`);
      if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) found.push(`too wide: ${name(el)}`);
    }
    for (const el of root.querySelectorAll('button, .row > span, .save, .note, h2, .about, .pay > span, .pay b')) {
      // The chips scroll sideways by design.
      if (el.closest('.chips, .hidden')) continue;
      const box = el.getBoundingClientRect();
      if (box.width && (box.left < -0.5 || box.right > innerWidth + 0.5)) found.push(`off screen: ${name(el)}`);
    }
    return found;
  });
}

/**
 * Faces unlike this Mac's for the scripts Martian Mono lacks, as another system substitutes its
 * own: other widths and other line heights.
 */
const OTHER_FACES: Record<string, string> = {
  ar: '"Times New Roman"',
  hi: '"Arial Unicode MS"',
  ja: '"Arial Unicode MS"',
  'zh-Hans': '"Arial Unicode MS"',
};

/**
 * Draws letters wider by `px`, and with `face` for the other scripts. Linux rounds each glyph's
 * advance up to a whole pixel, under 1px more; the wider steps leave room for wider fallback faces.
 */
function redraw(page: Page, px: number, face = '') {
  return page.evaluate(
    ([px, face]) => {
      const sheet = new CSSStyleSheet();
      // Rows off screen keep a placeholder height; lay them out, so their real one is measured.
      let css = '.sheet .countries .row { content-visibility: visible !important; }';
      if (px) {
        css += `.app :is(.row, .total, .bar, .adds, .modes, .keys, .sheet) * { letter-spacing: ${px}px; }
          .app .total .pay b, .app .total .pay b * { letter-spacing: calc(-0.05em + ${px}px); }`;
      }
      if (face) css += `html:root:root:root { --font: "Martian Mono", "Money Signs", ${face}, serif; }`;
      sheet.replaceSync(css);
      document.adoptedStyleSheets = [sheet];
    },
    [px, face] as const,
  );
}

const WIDER = [0, 0.5, 1, 1.5, 2];

/** The same, at every size, and again with letters drawn as other phones draw them. */
async function fits(page: Page, what: string, code: string) {
  for (const [width, height] of [[320, 568], [375, 667], [375, 553], [667, 375], [568, 320]] as const) {
    await page.setViewportSize({ width, height });
    for (const face of ['', OTHER_FACES[code] ?? '']) {
      for (const extra of WIDER) {
        await redraw(page, extra, face);
        expect(await faults(page), `${what} at ${width}×${height} +${extra}px ${face}`).toEqual([]);
      }
      if (!OTHER_FACES[code]) break;
    }
  }
  await redraw(page, 0);
  await page.setViewportSize({ width: 375, height: 667 });
}

async function axe(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  // As before the languages: the unit key shows "% / R$" and is named "Percent or amount", which
  // axe can only compare where the currency's sign has letters in it.
  const found = violations.filter(
    (rule) =>
      rule.id !== 'label-content-name-mismatch' ||
      rule.nodes.some((node) => !node.html.includes('<span>%</span>')),
  );
  expect(found).toEqual([]);
}

for (const entry of LANGUAGES) {
  test.describe(entry.code, () => {
    test.use({ locale: entry.locale, timezoneId: entry.zone });
    test.describe.configure({ timeout: 120_000 });
    const words = table(entry.code);

    test('the page is in its language, and price and discount take three taps', async ({ page }) => {
      await open(page, entry.path);
      await expect(page.locator('html')).toHaveAttribute('lang', entry.code);
      await expect(page.locator('html')).toHaveAttribute('dir', entry.code === 'ar' ? 'rtl' : 'ltr');
      expect((await page.title()).toLowerCase()).toContain(words['app.name']!.toLowerCase());
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', words['app.description']!);
      expect(await english(page, words)).toEqual([]);

      for (const digit of entry.price) await key(page, digit);
      await chip(page, entry.code === 'zh-Hans' ? '7折' : '30');
      expect(plain(await total(page).inputValue())).toBe(entry.pays);
      expect(await english(page, words)).toEqual([]);
    });

    test('the receipt fits, with nothing left in English', async ({ page }) => {
      await open(page, receipt(entry, '&d=30p,20p&t=8.25a'));
      expect(await english(page, words)).toEqual([]);
      await axe(page);
      await fits(page, 'two discounts and tax', entry.code);

      await open(page, receipt(entry, '&q=2&g=1x1x50&d=10p&t=8.25a'));
      expect(await english(page, words)).toEqual([]);
      await fits(page, 'a deal', entry.code);

      await open(page, receipt(entry));
      await page.locator('.pay').tap();
      for (const digit of entry.price === '80' ? '52' : '5200') await key(page, digit);
      await expect(page.locator('.lines .found')).toContainText(entry.code === 'zh-Hans' ? '6.5' : '35');
      expect(await english(page, words)).toEqual([]);
      await fits(page, 'a found percentage', entry.code);
    });

    test('every sheet opens, translated and uncut', async ({ page }) => {
      const base = receipt(entry);
      const check = async (what: string) => {
        await expect(dialog(page)).toBeVisible();
        expect(await english(page, words), what).toEqual([]);
        for (const [width, height] of [[320, 568], [375, 667], [667, 375]] as const) {
          await page.setViewportSize({ width, height });
          for (const extra of [0, 2]) {
            await redraw(page, extra, extra ? OTHER_FACES[entry.code] : '');
            expect(await faults(page), `${what} at ${width}×${height} +${extra}px`).toEqual([]);
          }
          await redraw(page, 0);
        }
        await page.setViewportSize({ width: 375, height: 667 });
      };

      await open(page, base);
      await menu(page);
      await check('menu');
      await axe(page);
      await dialog(page).locator('.row').first().tap();
      await expect(page.locator('.slip')).toBeVisible();
      await check('share');

      await open(page, base);
      await menu(page);
      await dialog(page).locator('.row').nth(2).tap();
      await expect(dialog(page).locator('.row [lang="ar"]')).toBeVisible();
      await check('language');
      await axe(page);
      await expect(dialog(page).locator('.row')).toHaveCount(LANGUAGES.length);
      await expect(dialog(page).locator(`.row:has([lang="${entry.code}"])`)).toHaveAttribute('aria-current', 'true');

      await open(page, base);
      await page.locator('.adds button').nth(1).tap();
      await check('deals');
      await axe(page);
      await dialog(page).locator('.row').nth(4).tap();
      await expect(dialog(page)).toHaveCount(0);
      expect(await english(page, words), 'deal editor').toEqual([]);
      await fits(page, 'deal editor', entry.code);

      await open(page, entry.path);
      await page.locator('.bar button').first().tap();
      await check('country');
      await page.getByRole('searchbox').fill('CA');
      await page.locator('.countries .row').filter({ hasText: 'CAD' }).first().tap();
      await check('province');
    });

    test('focus follows the order on the screen', async ({ page, browserName }) => {
      await open(page, receipt(entry, '&d=30p,20p&t=8.25a'));
      const order: string[] = [];
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
        order.push(
          await page.evaluate(() => {
            const now = document.activeElement as HTMLElement;
            const where = now.closest('.bar, .adds, .chips, .modes');
            return now.dataset.field ?? where?.className.split(' ')[0] ?? now.tagName;
          }),
        );
      }
      // The order English has: each line, then the strip above the keys that changes it.
      expect(order.join(' ')).toBe(
        'bar bar price chips d1 chips d2 chips tax modes adds adds pay modes',
      );
    });

    test('nothing shifts on load, and a tap is answered within 50 ms', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'needs layout-shift entries and throttling');
      await page.setViewportSize({ width: 375, height: 667 });
      await page.addInitScript(() => {
        const state = window as unknown as { shift: number };
        state.shift = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
            if (!e.hadRecentInput) state.shift += e.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      for (const path of [entry.path, receipt(entry, '&d=30p,20p&t=8.25a')]) {
        await open(page, path);
        await page.waitForLoadState('load');
        await page.evaluate(async () => {
          await new Promise((done) => (window.requestIdleCallback ?? setTimeout)(done));
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        });
        expect(await page.evaluate(() => (window as unknown as { shift: number }).shift), path).toBeLessThan(0.02);
      }

      const session = await page.context().newCDPSession(page);
      await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await page.evaluate(() => {
        const state = window as unknown as { times: number[] };
        state.times = [];
        let tapped = 0;
        document.addEventListener('pointerdown', () => (tapped = performance.now()), true);
        new MutationObserver(() => {
          if (!tapped) return;
          const start = tapped;
          tapped = 0;
          requestAnimationFrame(() => setTimeout(() => state.times.push(performance.now() - start)));
        }).observe(document.querySelector('.pay .sizer')!, { characterData: true, childList: true, subtree: true });
      });
      await page.locator('[data-field="price"]').tap();
      for (const [i, digit] of [...'12345'].entries()) {
        await key(page, digit);
        await page.waitForFunction((n) => (window as unknown as { times: number[] }).times.length >= n, i + 1);
      }
      const times = await page.evaluate(() => (window as unknown as { times: number[] }).times);
      console.log(`${entry.code}: tap to painted total ${times.map((t) => t.toFixed(0)).join(', ')} ms`);
      expect(times.sort((a, b) => a - b)[2]).toBeLessThanOrEqual(50);
    });

    test('the first load is within the budgets, and counts what is downloaded', async ({ page }) => {
      const fetched: string[] = [];
      page.on('request', (request) => {
        const { pathname } = new URL(request.url());
        if (pathname.endsWith('.js')) fetched.push(pathname);
      });
      await open(page, entry.path);
      await page.waitForLoadState('networkidle');
      const file = pages().find((other: { code: string }) => other.code === entry.code)!;
      const result = measure('dist', file.page);
      expect(result.ok, `JavaScript ${result.js}, total ${result.total}`).toBe(true);
      const scripts = (paths: string[]) => [...new Set(paths)].filter((p) => p !== '/sw.js').sort();
      const counted = result.rows.filter((row: { type: string }) => row.type === 'js');
      expect(scripts(fetched)).toEqual(scripts(counted.map((row: { path: string }) => row.path)));
    });
  });
}

/** A visitor whose browser asks for these languages, on a blank page. */
async function visitor(browser: Browser, languages: string[], blocked = false) {
  const context = await browser.newContext({ locale: languages[0] });
  await context.addInitScript(
    ([list, blocked]) => {
      Object.defineProperty(navigator, 'languages', { get: () => list });
      if (blocked) {
        Object.defineProperty(window, 'localStorage', {
          get: () => {
            throw new DOMException('Blocked', 'SecurityError');
          },
        });
      }
    },
    [languages, blocked] as const,
  );
  return context.newPage();
}

const address = (page: Page) => new URL(page.url()).pathname;
const settled = async (page: Page, path: string) => {
  await expect.poll(() => address(page)).toBe(path);
  await expect(page.locator('.app[data-ready]')).toBeVisible();
};
const choose = async (page: Page, code: string) => {
  await menu(page);
  const current = table((await page.locator('html').getAttribute('lang'))!);
  await dialog(page).getByRole('button', { name: current['menu.language'] }).tap();
  await dialog(page).locator(`.row:has([lang="${code}"])`).tap();
};

test.describe('choosing the language', () => {
  for (const [languages, path] of [
    [['fr-CA'], '/fr/'],
    [['es-419'], '/es/'],
    [['pt-PT'], '/pt-br/'],
    [['zh-CN'], '/zh-hans/'],
    [['zh-Hans-HK'], '/zh-hans/'],
    [['zh-TW', 'fr'], '/'],
    [['zh-Hant'], '/'],
    [['nl-NL', 'de-AT'], '/de/'],
    [['nl-NL'], '/'],
    [['en-GB', 'fr-FR'], '/'],
    [['ar-EG'], '/ar/'],
    [['hi'], '/hi/'],
    [['ja-JP'], '/ja/'],
  ] as const) {
    test(`${languages.join(', ')} on "/" reads ${path}`, async ({ browser }) => {
      const page = await visitor(browser, [...languages]);
      await page.goto('/');
      await settled(page, path);
      await page.context().close();
    });
  }

  test('the receipt in the address is kept', async ({ browser }) => {
    const page = await visitor(browser, ['de-DE']);
    await page.goto('/#v=1&c=USD&p=80&d=30p');
    await settled(page, '/de/');
    expect(plain(await total(page).inputValue())).toBe('56,00 $');
    await page.context().close();
  });

  test('a language address opened directly stays', async ({ browser }) => {
    const page = await visitor(browser, ['de-DE']);
    await page.goto('/ja/');
    await settled(page, '/ja/');
    await page.context().close();
  });

  for (const blocked of [false, true]) {
    test(`English can be chosen, and stays${blocked ? ', with storage blocked' : ''}`, async ({ browser }) => {
      const page = await visitor(browser, ['de-DE'], blocked);
      await page.goto('/');
      await settled(page, '/de/');
      await choose(page, 'en');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await settled(page, '/');
      if (!blocked) {
        await page.goto('about:blank');
        await page.goto('/');
        await settled(page, '/');
      }
      await page.context().close();
    });
  }

  test('a chosen language wins over the browser’s list', async ({ browser }) => {
    const page = await visitor(browser, ['de-DE']);
    await page.goto('/fr/');
    await choose(page, 'ja');
    await settled(page, '/ja/');
    await page.goto('about:blank');
    await page.goto('/');
    await settled(page, '/ja/');
    await page.context().close();
  });

  test('switching keeps the receipt exactly', async ({ browser }) => {
    const page = await visitor(browser, ['en-US']);
    await page.goto('/#v=1&c=CAD&p=80&q=3&d=30p,5a&t=14.975a');
    await settled(page, '/');
    const digits = async () => plain(await total(page).inputValue()).replace(/\D/g, '');
    const before = await digits();
    for (const code of ['fr', 'ar', 'zh-Hans', 'en']) {
      await choose(page, code);
      await expect(page.locator('html')).toHaveAttribute('lang', code);
      await expect(page.locator('.app[data-ready]')).toBeVisible();
      expect(await digits(), code).toBe(before);
      await expect(page.locator('.bar button').first()).toContainText('CA');
    }
    await page.context().close();
  });

  test('a Home Screen icon opens in the language it was made in', async ({ browser }) => {
    const page = await visitor(browser, ['en-US']);
    await page.goto('/?pwa=es');
    await settled(page, '/es/');
    const manifest = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifest).toBe('/manifests/es.webmanifest');
    const json = await (await page.request.get(manifest!)).json();
    expect(json).toMatchObject({ lang: 'es', start_url: '/?pwa=es', id: '/' });
    await page.context().close();
  });

  test('a shared link is the plain address, and each receiver reads their own language', async ({ browser }) => {
    const sender = await visitor(browser, ['fr-FR']);
    await sender.context().addInitScript(() => {
      const shared: string[] = [];
      Object.assign(window, { shared });
      Object.defineProperty(navigator, 'share', {
        value: async (data: { url: string }) => void shared.push(data.url),
      });
    });
    await sender.goto('/fr/#v=1&c=EUR&p=80&d=30p');
    await settled(sender, '/fr/');
    await menu(sender);
    await dialog(sender).locator('.row').first().tap();
    await dialog(sender).locator('.do.main').tap();
    const [link] = await sender.evaluate(() => (window as unknown as { shared: string[] }).shared);
    expect(new URL(link!).pathname).toBe('/');

    const receiver = await visitor(browser, ['de-DE']);
    await receiver.goto(link!);
    await settled(receiver, '/de/');
    expect(plain(await total(receiver).inputValue())).toBe('56,00 €');
    await sender.context().close();
    await receiver.context().close();
  });

  test('country, currency and tax don’t follow the language', async ({ browser }) => {
    const page = await visitor(browser, ['fr-FR']);
    await page.goto('/fr/#v=1&c=JPY&p=8000&t=10a');
    await settled(page, '/fr/');
    expect(plain(await total(page).inputValue())).toBe('8 800 ¥');
    await page.context().close();
  });
});

test.describe('折, in Simplified Chinese', () => {
  test.use({ locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  const lines = (page: Page) => page.locator('.lines');

  test('85 is 8.5折, and the key switches between 折 and %', async ({ page }) => {
    await open(page, '/zh-hans/#v=1&c=CNY&p=100');
    await page.locator('.adds button').first().tap();
    await key(page, '8');
    await key(page, '5');
    await expect(lines(page)).toContainText('8.5折');
    expect(plain(await total(page).inputValue())).toBe('¥85.00');
    await expect(page.locator('.keys .on')).toHaveText('折');
    await page.locator('.keys .fn').filter({ hasText: '折' }).tap();
    await expect(page.locator('.keys .on')).toHaveText('%');
    await expect(page.locator('.chips button').first()).toContainText('%');
    expect(plain(await total(page).inputValue())).toBe('¥85.00');
  });

  test('two 折 stack as the shop means them', async ({ page }) => {
    await open(page, '/zh-hans/#v=1&c=CNY&p=100');
    await chip(page, '7折');
    await page.locator('.adds button').first().tap();
    await chip(page, '9折');
    await expect(lines(page)).toContainText('7折');
    await expect(lines(page)).toContainText('折上9折');
    expect(plain(await total(page).inputValue())).toBe('¥63.00');
  });

  for (const [deal, saving] of [
    ['g=1x1x50', '7.5折'],
    ['g=1x1x100', '5折'],
  ] as const) {
    test(`${deal} on two is ${saving}`, async ({ page }) => {
      await open(page, `/zh-hans/#v=1&c=CNY&p=100&q=2&${deal}`);
      await expect(page.locator('.under')).toContainText(saving);
    });
  }

  test('other languages show the same link as percent off', async ({ page }) => {
    await open(page, '/fr/#v=1&c=CNY&p=100&d=15p');
    await expect(lines(page)).toContainText('15');
    await expect(page.locator('.app')).not.toContainText('折');
  });
});

test.describe('right to left', () => {
  test.use({ locale: 'ar-SA', timezoneId: 'Asia/Riyadh' });
  const box = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())!;

  test('the receipt, chips and sheets mirror, and the number pad does not', async ({ page }) => {
    await open(page, '/ar/#v=1&c=SAR&p=80&d=30p');
    const label = await box(page, '.lines .row >> nth=0 >> span >> nth=0');
    const amount = await box(page, '.lines .row >> nth=0 >> .sizer');
    expect(label.x).toBeGreaterThan(amount.x);
    const one = (await page.locator('.keys button').getByText('1', { exact: true }).boundingBox())!;
    const three = (await page.locator('.keys button').getByText('3', { exact: true }).boundingBox())!;
    expect(one.x).toBeLessThan(three.x);
    const first = await box(page, '.chips button >> nth=0');
    const second = await box(page, '.chips button >> nth=1');
    expect(first.x).toBeGreaterThan(second.x);

    await page.locator('.chips button').nth(1).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.chips button').nth(2)).toBeFocused();

    await menu(page);
    const title = await box(page, '.sheet h2');
    const shut = await box(page, '.sheet header button');
    expect(shut.x).toBeLessThan(title.x);
  });
});

// A sign is never broken, so the country button has to hold the widest of them.
test.describe('the country button', () => {
  const currencies = [
    ...new Set(
      (JSON.parse(readFileSync('src/data/countries.json', 'utf8')) as { currency: string }[]).map(
        (country) => country.currency,
      ),
    ),
  ];

  for (const code of ['ar', 'en', 'fr', 'hi']) {
    const entry = LANGUAGES.find((other) => other.code === code)!;
    test.describe(code, () => {
      test.use({ locale: entry.locale, timezoneId: entry.zone });

      test('holds every currency sign, however wide it is drawn', async ({ page }) => {
        test.setTimeout(120_000);
        // XOF has the widest sign in Latin letters, SDG the widest in Arabic ones.
        for (const currency of ['XOF', 'SDG', 'SAR']) {
          for (const [width, height] of [[320, 568], [568, 320], [667, 375]] as const) {
            await page.setViewportSize({ width, height });
            await open(page, `${entry.path}#v=1&c=${currency}&p=80`);
            for (const face of ['', OTHER_FACES[code] ?? '"Times New Roman"']) {
              for (const extra of [0, 1, 1.5, 2, 3]) {
                await redraw(page, extra, face);
                const bad = await page.evaluate(
                  ([currencies, languages]) => {
                    const sign = document.querySelector('.bar bdi')!;
                    const button = sign.closest('button')!;
                    const own = sign.textContent!;
                    // What any of the languages writes for any country, and what is there now.
                    const all = new Set([own]);
                    for (const language of languages) {
                      for (const currency of currencies) {
                        const text = new Intl.NumberFormat(`${language}-u-nu-latn`, {
                          style: 'currency',
                          currency,
                          currencyDisplay: 'narrowSymbol',
                        })
                          .formatToParts(0)
                          .find((part) => part.type === 'currency')!.value;
                        all.add(document.documentElement.lang === 'ar' ? `\u200f${text}` : text);
                      }
                    }
                    const found: string[] = [];
                    for (const text of all) {
                      sign.textContent = text;
                      const box = button.getBoundingClientRect();
                      const drawn = sign.getBoundingClientRect();
                      const clear = [...document.querySelectorAll('.adds button')].every((add) => {
                        const other = add.getBoundingClientRect();
                        return !other.width || other.right <= box.left + 0.5 || other.left >= box.right - 0.5;
                      });
                      if (
                        button.scrollWidth > button.clientWidth + 1 ||
                        button.scrollHeight > button.clientHeight + 1 ||
                        drawn.left < box.left - 0.5 ||
                        drawn.right > box.right + 0.5 ||
                        box.width < 44 ||
                        box.height < 44 ||
                        !clear
                      ) {
                        found.push(text);
                      }
                    }
                    sign.textContent = own;
                    return found;
                  },
                  [currencies, LANGUAGES.map((other) => other.code)] as const,
                );
                expect(bad, `${currency} at ${width}×${height} +${extra}px ${face}`).toEqual([]);
              }
            }
          }
        }
      });
    });
  }
});
