// The calculator inside the guide articles (layouts/CalculatorSlot.astro), PLAN.md section 11.
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

const test = base.extend<{ quiet: void }>({
  quiet: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
      page.on('pageerror', (error) => problems.push(error.message));
      await use();
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

test.use({ viewport: { width: 1280, height: 800 }, locale: 'en-US' });

const PAGES: [string, string[]][] = [
  ['/stacked-discounts/', ['$48.50']],
  ['/sales-tax/', ['$60.96', '€44.80']],
  ['/bogo/', ['$60.00']],
];

const embeds = (page: Page) => page.locator('.embed');

/** Scrolls each calculator near so it is drawn. */
async function draw(page: Page) {
  for (const box of await embeds(page).all()) {
    await box.scrollIntoViewIfNeeded();
    await expect(box.locator('.app[data-ready]')).toBeVisible();
  }
}

const stored = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage }));

for (const [path, totals] of PAGES) {
  test(`${path} is filled with its examples and leaves the page alone`, async ({ page }) => {
    await page.goto(path);
    await expect(embeds(page).first()).toBeAttached();
    expect(await page.evaluate(() => [scrollY, document.activeElement?.tagName])).toEqual([0, 'BODY']);
    await draw(page);
    for (const [i, total] of totals.entries()) {
      await expect(embeds(page).nth(i).getByRole('textbox', { name: 'You pay' })).toHaveValue(total);
    }
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
    expect(new URL(page.url()).hash).toBe('');
    expect(await stored(page)).toBe('{}');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main')).toHaveCount(1);
  });

  test(`${path} passes axe with its calculators drawn`, async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(path);
      await draw(page);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
    }
  });
}

test('neither reads nor writes what the calculator has saved', async ({ page }) => {
  await page.goto('/help/');
  await page.evaluate(() => {
    localStorage.setItem('dc.prefs.v1', '{"country":"FR","visits":7}');
    localStorage.setItem(
      'dc.calc.v1',
      JSON.stringify({ time: Date.now(), country: 'FR', province: null, link: '#v=1&c=EUR&p=5' }),
    );
  });
  const before = await stored(page);
  await page.goto('/stacked-discounts/');
  await draw(page);
  const calculator = embeds(page).first();
  const total = calculator.getByRole('textbox', { name: 'You pay' });
  await expect(total).toHaveValue('$48.50');

  // It works: a new price, another discount, a deal, and back to nothing.
  await calculator.getByRole('textbox', { name: 'Price' }).click();
  await page.keyboard.type('100');
  await expect(total).toHaveValue('$60.62');
  await calculator.getByRole('button', { name: '+ Deal' }).click();
  await calculator.getByRole('button', { name: 'Buy 1, get 1 free' }).click();
  await expect(total).toHaveValue('$60.62');
  await calculator.getByRole('button', { name: 'New', exact: true }).click();
  await expect(total).toHaveValue('$0.00');

  expect(await stored(page)).toBe(before);
  expect(new URL(page.url()).hash).toBe('');
});

test('keys and paste elsewhere in the article are not the calculator’s', async ({ page }) => {
  await page.goto('/stacked-discounts/');
  await draw(page);
  const total = embeds(page).first().getByRole('textbox', { name: 'You pay' });
  await page.locator('h1').click();
  await page.keyboard.type('999');
  await expect(total).toHaveValue('$48.50');
});

test('a keyboard can go through it and out the other side', async ({ page, browserName }) => {
  await page.goto('/stacked-discounts/');
  await draw(page);
  await embeds(page).first().getByRole('textbox', { name: 'Price' }).focus();
  // Safari leaves links out of the Tab order unless Option is held.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const after = page.getByRole('link', { name: 'Open this in the calculator' });
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press(tab);
    if (await after.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error('focus never left the calculator');
});

for (const width of [600, 768, 1280]) {
  test(`sits inside the article at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('/sales-tax/');
    await draw(page);
    const box = (await embeds(page).first().boundingBox())!;
    const paper = (await page.locator('.page-paper').boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(430);
    expect(box.x).toBeGreaterThan(paper.x);
    expect(box.x + box.width).toBeLessThan(paper.x + paper.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // Nothing is cut off by the frame it is drawn in.
    for (const part of ['.pay', '.keys']) {
      const inner = (await embeds(page).first().locator(part).boundingBox())!;
      expect(inner.y).toBeGreaterThanOrEqual(box.y);
      expect(inner.y + inner.height).toBeLessThanOrEqual(box.y + box.height);
    }
  });
}

for (const width of [320, 390, 599]) {
  test(`at ${width} there is the static example and a link, and no calculator`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const fetched: string[] = [];
    page.on('request', (request) => fetched.push(request.url()));
    await page.goto('/sales-tax/');
    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.app')).toHaveCount(0);
    await expect(embeds(page).first()).toBeHidden();
    await expect(page.locator('[data-calculator-slot] a').first()).toBeVisible();
    expect(fetched.filter((url) => /\/(embed|Calculator|Sheets)\.[^/]*\.js/.test(url))).toEqual([]);
  });
}
