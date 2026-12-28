// PLAN.md section 8 on the screen itself: sizes, targets, accessibility, shift and speed.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { test } from './problems';

test.use({ locale: 'en-US', timezoneId: 'America/New_York' });

async function open(page: Page, path = '/') {
  await page.goto(path);
  await expect(page.locator('.app[data-ready]')).toBeVisible();
}
const ONE = '/#v=1&c=USD&p=80&d=30p&t=8.25a';
const TWO = '/#v=1&c=USD&p=80&d=30p,20p&t=8.25a';

/** Visible controls smaller than a finger. */
const small = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.app button, .app input, .app a, .lines .row')]
      .filter((el) => el.checkVisibility({ visibilityProperty: true }))
      .flatMap((el) => {
        const box = el.getBoundingClientRect();
        const inKeys = !!el.closest('.keys');
        const isValue = el.matches('input.value');
        // A value's line is its target; the input inside it still has the height.
        const wide = isValue ? 23.5 : 43.5;
        const tall = el.matches('.sub') ? 0 : inKeys ? 47.5 : 43.5;
        return box.width >= wide && box.height >= tall
          ? []
          : [`${el.outerHTML.slice(0, 80)} ${box.width}x${box.height}`];
      }),
  );

const overflow = (page: Page) =>
  page.evaluate(() => ({
    across: document.documentElement.scrollWidth - innerWidth,
    down: document.documentElement.scrollHeight - innerHeight,
  }));

for (const [width, height] of [
  [320, 568],
  [375, 553],
  [375, 667],
  [390, 844],
  [667, 375],
  [768, 1024],
  [1280, 800],
  // 200% zoom of 1280 × 800 and of 768 × 1024.
  [640, 400],
  [384, 512],
] as const) {
  test(`fits ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, ONE);
    expect(await overflow(page)).toEqual({ across: 0, down: 0 });
    for (const selector of ['.pay', '.save', '.keys']) {
      await expect(page.locator(selector)).toBeInViewport({ ratio: 0.99 });
    }
    expect(await small(page)).toEqual([]);
    // Large enough for price, a discount and tax: nothing scrolled away.
    if (height >= 553) {
      const hidden = await page.locator('.lines').evaluate((el) => el.scrollHeight - el.clientHeight);
      expect(hidden).toBeLessThanOrEqual(0);
    }
    const value = page.getByRole('textbox', { name: 'You pay' });
    expect(await value.evaluate((el: HTMLInputElement) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  });
}

/** Width in device pixels of what is painted in a clip, against the colour of its corner. */
async function inkWidth(page: Page, clip: { x: number; y: number; width: number; height: number }) {
  const png = (await page.screenshot({ clip, caret: 'initial' })).toString('base64');
  const blank = await page.context().newPage();
  const width = await blank.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height).data;
    let left = image.width;
    let right = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const far = [0, 1, 2].reduce((sum, c) => sum + Math.abs(pixels[i + c]! - pixels[c]!), 0);
      if (far < 180) continue;
      const x = (i / 4) % image.width;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
    }
    return right - left;
  }, png);
  await blank.close();
  return width;
}

/** The total must paint as wide as the same text in the same type with nothing around it. */
async function totalIsWhole(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const b = page.locator('.pay b');
  const { box, selected, size } = await b.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return {
      box: { x: r.x, y: r.y, width: r.width, height: r.height },
      selected: el.classList.contains('sel'),
      size: parseFloat(style.fontSize),
    };
  });
  // A selected total is its own dark block; otherwise look a little beyond the element.
  const beside = selected ? -1 : size * 0.12;
  const painted = await inkWidth(page, {
    x: box.x - beside,
    y: box.y,
    width: Math.min(box.width + 2 * beside, page.viewportSize()!.width - box.x + beside),
    height: box.height,
  });
  const free = await b.evaluate((el) => {
    const copy = document.createElement('span');
    copy.id = 'reference';
    copy.textContent = el.querySelector('.sizer')!.textContent;
    const from = getComputedStyle(el);
    for (const name of ['font', 'fontStretch', 'letterSpacing', 'direction'] as const) {
      copy.style[name] = from[name];
    }
    copy.style.cssText += ';position:fixed;left:0;top:0;z-index:99;white-space:pre;direction:ltr;padding:0 24px;background:#fff;color:#000';
    el.closest('.app')!.append(copy);
    const r = copy.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  const whole = await inkWidth(page, free);
  await page.evaluate(() => document.getElementById('reference')!.remove());
  expect(Math.abs(painted - whole), `painted ${painted}px of ${whole}px`).toBeLessThanOrEqual(2);
}

for (const scale of [2, 3]) {
  test.describe(`at ${scale}x`, () => {
    // WebKit reports the stylesheet Playwright adds to take a screenshot, so no policy here.
    test.use({ deviceScaleFactor: scale, viewport: { width: 375, height: 667 }, bypassCSP: true });

    test('the total’s last digit is not clipped, in any look', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const path of ['/', TWO, ONE, '/#v=1&c=USD&p=999999999.99']) {
        await page.goto('about:blank');
        await open(page, path);
        await totalIsWhole(page);
      }
      await page.getByRole('textbox', { name: 'You pay' }).tap();
      await expect(page.locator('.pay b.sel')).toBeVisible();
      await totalIsWhole(page);
      await page.evaluate(() => (document.documentElement.dir = 'rtl'));
      await totalIsWhole(page);
    });

    test('values share the baseline of the words beside them', async ({ page }) => {
      for (const height of [667, 844]) {
        await page.setViewportSize({ width: 390, height });
        await page.goto('about:blank');
        await open(page, TWO);
        const spread = await page.evaluate(() =>
          [...document.querySelectorAll('.lines .row > span:first-child')].map((cell) => {
            const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
            const bottoms: number[] = [];
            const range = document.createRange();
            while (walker.nextNode()) {
              if (!walker.currentNode.textContent!.trim()) continue;
              range.selectNodeContents(walker.currentNode);
              bottoms.push(range.getBoundingClientRect().bottom);
            }
            return Math.max(...bottoms) - Math.min(...bottoms);
          }),
        );
        expect(spread.length).toBeGreaterThan(3);
        for (const gap of spread) expect(gap).toBeLessThan(0.1);
        // What is seen is that text; the input over it paints nothing.
        for (const input of await page.locator('.lines input.value').all()) {
          await expect(input).toHaveCSS('-webkit-text-fill-color', 'rgba(0, 0, 0, 0)');
        }
      }
    });
  });
}

test('the longest total stays on one line at 320', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, '/#v=1&c=USD&p=999999999.99');
  const pay = (await page.locator('.pay b').boundingBox())!;
  const label = (await page.locator('.pay > span').boundingBox())!;
  expect(pay.x).toBeGreaterThan(label.x + label.width);
  expect(pay.x + pay.width).toBeLessThanOrEqual(320);
});

test('right to left mirrors the receipt and not the keys', async ({ page }) => {
  await open(page, TWO);
  await page.evaluate(() => (document.documentElement.dir = 'rtl'));
  expect((await overflow(page)).across).toBe(0);
  const x = async (name: string) =>
    (await page.locator('.keys button').getByText(name, { exact: true }).boundingBox())!.x;
  expect(await x('1')).toBeLessThan(await x('3'));
  const label = (await page.getByText('Price', { exact: true }).boundingBox())!;
  const value = (await page.getByRole('textbox', { name: 'Price' }).boundingBox())!;
  expect(label.x).toBeGreaterThan(value.x);
});

test('nothing moves under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const running = () => page.evaluate(() => document.getAnimations().length);
  for (const name of ['8', '0']) await page.locator('.keys button').getByText(name, { exact: true }).tap();
  await page.getByRole('button', { name: '+ Discount' }).tap();
  expect(await running()).toBe(0);
  await page.getByRole('button', { name: 'Menu' }).tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await running()).toBe(0);
});

const STATES: [string, string, (page: Page) => Promise<unknown>][] = [
  ['empty', '/', async () => {}],
  ['stacked', TWO, async () => {}],
  ['tax', TWO, (p) => p.getByRole('textbox', { name: 'Tax rate, percent' }).tap()],
  ['reverse', '/#v=1&c=USD&p=80', (p) => p.getByRole('textbox', { name: 'You pay' }).tap()],
  ['deal editor', '/#v=1&c=USD&p=18&q=2&s=2x30', (p) => p.getByRole('button', { name: '2 for $30.00' }).tap()],
  ['deals', '/', (p) => p.getByRole('button', { name: '+ Deal' }).tap()],
  ['country', '/', (p) => p.locator('.bar button').first().tap()],
  ['menu', '/', (p) => p.getByRole('button', { name: 'Menu' }).tap()],
  [
    'share',
    TWO,
    async (p) => {
      await p.getByRole('button', { name: 'Menu' }).tap();
      await p.getByRole('button', { name: 'Share this receipt' }).tap();
    },
  ],
  [
    'province',
    '/#v=1&c=CAD&p=80',
    async (p) => {
      await p.getByRole('button', { name: '+ Tax' }).tap();
    },
  ],
];

for (const scheme of ['light', 'dark'] as const) {
  test(`axe finds nothing, ${scheme}`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    for (const [name, path, arrange] of STATES) {
      // Each state starts from nothing: no restored receipt, no remembered answers.
      if (page.url() !== 'about:blank') {
        await page.evaluate(() => localStorage.clear());
        await page.goto('about:blank');
      }
      await open(page, path);
      await arrange(page);
      if (['deals', 'country', 'menu', 'share', 'province'].includes(name)) {
        await expect(page.getByRole('dialog')).toBeVisible();
      }
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(violations.map((v) => `${v.id} ${v.nodes[0]?.html}`), name).toEqual([]);
      expect(await small(page), name).toEqual([]);
    }
  });
}

test.describe('measured in Chromium', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'needs layout-shift entries and throttling');

  for (const [name, timezone, path] of [
    ['first visit, US', 'America/New_York', '/'],
    ['first visit, France', 'Europe/Paris', '/'],
    ['first visit, Japan', 'Asia/Tokyo', '/'],
    ['a restored receipt', 'America/New_York', TWO],
  ] as const) {
    test(`layout shift on load: ${name}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ baseURL, timezoneId: timezone, locale: 'en-US', viewport: { width: 375, height: 667 } });
      const page = await context.newPage();
      await page.addInitScript(() => {
        const state = window as unknown as { shift: number };
        state.shift = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
            if (!entry.hadRecentInput) state.shift += entry.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await open(page, path);
      // Late shifts come from the font and from what loads when the page is idle.
      await page.waitForLoadState('load');
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((done) => (window.requestIdleCallback ?? setTimeout)(done));
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      });
      const shift = await page.evaluate(() => (window as unknown as { shift: number }).shift);
      console.log(`layout shift, ${name}: ${shift.toFixed(4)}`);
      expect(shift).toBeLessThan(0.02);
      await context.close();
    });
  }

  test('layout shift on load: a restored receipt on a slow phone', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport: { width: 375, height: 667 } });
    const page = await context.newPage();
    // The empty page is painted well before the script that restores the receipt.
    await page.route('**/_astro/*.js', async (route) => {
      await new Promise((done) => setTimeout(done, 800));
      await route.continue();
    });
    await page.addInitScript(() => {
      const state = window as unknown as { shift: number };
      state.shift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number }[]) {
          state.shift += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await open(page, TWO);
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    expect(await page.evaluate(() => (window as unknown as { shift: number }).shift)).toBeLessThan(0.02);
    await context.close();
  });

  test('tap to updated total is within 50 ms at a quarter of the speed', async ({ page }) => {
    await open(page, TWO);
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
        // After the frame that shows it has been produced.
        requestAnimationFrame(() => setTimeout(() => state.times.push(performance.now() - start)));
      }).observe(document.querySelector('.pay .sizer')!, { characterData: true, childList: true, subtree: true });
    });
    await page.getByRole('textbox', { name: 'Price' }).tap();
    for (const [i, name] of [...'1234567'].entries()) {
      await page.locator('.keys button').getByText(name, { exact: true }).tap();
      // One tap at a time: the next waits until this one is on screen and timed.
      await page.waitForFunction(
        (count) => (window as unknown as { times: number[] }).times.length >= count,
        i + 1,
      );
    }
    const times = await page.evaluate(() => (window as unknown as { times: number[] }).times);
    console.log(`tap to painted total, 4x throttle: ${times.map((t) => t.toFixed(1)).join(', ')} ms`);
    expect(times.length).toBe(7);
    expect(times.sort((a, b) => a - b)[3]).toBeLessThanOrEqual(50);
  });
});
