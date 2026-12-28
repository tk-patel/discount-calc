// One test per fault found in review, so none of them comes back.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { measure } from '../../scripts/check-size.mjs';
import { test } from './problems';

test.use({ locale: 'en-US', timezoneId: 'America/New_York' });

async function open(page: Page, path = '/') {
  await page.goto(path);
  await expect(page.locator('.app[data-ready]')).toBeVisible();
}
async function reload(page: Page) {
  await page.reload();
  await expect(page.locator('.app[data-ready]')).toBeVisible();
}
const key = (page: Page, name: string) =>
  page.locator('.keys button').getByText(name, { exact: true }).tap();
async function keys(page: Page, text: string) {
  for (const char of text) await key(page, char);
}
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const total = (page: Page) => field(page, 'You pay');
const lines = (page: Page) => page.locator('.lines');
const spoken = (page: Page) => page.locator('[aria-live]');
const chip = (page: Page, percent: number) =>
  page.locator('.chips').getByRole('button', { name: `${percent}%`, exact: true });

test('the real input is drawn, with clear text, so that iOS offers Paste on it', async ({ page }) => {
  await open(page);
  await keys(page, '80');
  for (const input of await page.locator('input.value').all()) {
    await expect(input).toHaveCSS('opacity', '1');
    await expect(input).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
    await expect(input).toHaveCSS('-webkit-text-fill-color', 'rgba(0, 0, 0, 0)');
  }
});

test.describe('tax follows the law, not an old memory of it', () => {
  test.use({ timezoneId: 'Asia/Ho_Chi_Minh' });
  const BEFORE = new Date('2026-12-30T12:00:00+07:00');
  const AFTER = new Date('2027-01-02T12:00:00+07:00');
  const taxLine = (page: Page) => field(page, 'Tax rate, percent');

  async function at(page: Page, time: Date) {
    await page.clock.setFixedTime(time);
    await reload(page);
  }
  async function start(page: Page, time = BEFORE) {
    await page.clock.setFixedTime(time);
    await open(page);
    await keys(page, '100000');
    await expect(taxLine(page)).toHaveValue('8%');
  }

  test('tapping the tax line or the mode in use stores no rate', async ({ page }) => {
    await start(page);
    await taxLine(page).tap();
    await page.getByRole('radio', { name: 'In the price' }).tap();
    await button(page, 'New').tap();
    await at(page, AFTER);
    await keys(page, '100000');
    await expect(taxLine(page)).toHaveValue('10%');
  });

  test('a receipt put away before midnight comes back at the new rate', async ({ page }) => {
    await start(page, new Date('2026-12-31T23:50:00+07:00'));
    await taxLine(page).tap();
    await at(page, new Date('2027-01-01T00:10:00+07:00'));
    await expect(total(page)).toHaveValue(/100,000/);
    await expect(taxLine(page)).toHaveValue('10%');
  });

  test('a rate an earlier version stored unasked gives way once it is out of date', async ({ page }) => {
    await open(page);
    await page.evaluate(() =>
      localStorage.setItem(
        'dc.prefs.v1',
        JSON.stringify({ taxByCountry: { VN: { mode: 'included', rate: '8' } } }),
      ),
    );
    await at(page, AFTER);
    await keys(page, '100000');
    await expect(taxLine(page)).toHaveValue('10%');
  });

  test('a rate the shopper typed stays, even one the data has left behind', async ({ page }) => {
    await start(page);
    await taxLine(page).tap();
    await keys(page, '8');
    await button(page, 'New').tap();
    await at(page, AFTER);
    await keys(page, '100000');
    await expect(taxLine(page)).toHaveValue('8%');
  });

  for (const [country, zone, rate, days] of [
    ['KZ', 'Asia/Almaty', '16%', ['2026-12-30', '2027-01-02']],
    ['JP', 'Asia/Tokyo', '10%', ['2027-03-30', '2027-04-02']],
  ] as const) {
    test.describe(country, () => {
      test.use({ timezoneId: zone });
      test(`keeps ${rate} across its scheduled date, restored receipt and all`, async ({ page }) => {
        await page.clock.setFixedTime(new Date(`${days[0]}T12:00:00Z`));
        await open(page);
        await keys(page, '1000');
        await taxLine(page).tap();
        await at(page, new Date(`${days[1]}T12:00:00Z`));
        await expect(taxLine(page)).toHaveValue(rate);
      });
    });
  }
});

test.describe('a phone on its side', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('keeps clear of the cut-out on both sides', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'only Chromium can pretend to have safe areas');
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 59, right: 59, bottom: 21 } });
    await open(page);
    await keys(page, '80');
    for (const part of ['.bar button >> nth=0', '.lines .row >> nth=0', '.total', '.keys']) {
      const box = (await page.locator(part).first().boundingBox())!;
      expect(box.x, part).toBeGreaterThanOrEqual(59);
      expect(box.x + box.width, part).toBeLessThanOrEqual(844 - 59);
    }
    for (const part of ['.under', '.keys button >> nth=-1']) {
      const box = (await page.locator(part).first().boundingBox())!;
      expect(box.y + box.height, part).toBeLessThanOrEqual(390 - 21);
    }
  });

  test('does not scroll while Undo is offered', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await button(page, 'New').tap();
    await expect(button(page, 'Undo')).toBeVisible();
    // Polled: while the total is still rolling into place it can reach past the screen's edge.
    await expect
      .poll(() => page.evaluate(() => document.scrollingElement!.scrollHeight - innerHeight))
      .toBeLessThanOrEqual(0);
  });
});

test.describe('by keyboard', () => {
  const focused = (page: Page) =>
    page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      return el.getAttribute('aria-label') ?? el.textContent!.trim();
    });
  async function tab(page: Page, ...wanted: string[]) {
    for (const [step, name] of wanted.entries()) {
      await page.keyboard.press(name.startsWith('<') ? 'Shift+Tab' : 'Tab');
      await expect.poll(() => focused(page), `step ${step}`).toBe(name.replace('<', ''));
    }
  }

  test('Tab reaches the chips and the modes of the line being edited, both ways', async ({ page }) => {
    await open(page, '/#v=1&c=USD&p=80&d=30p,20p&t=8.25a');
    await field(page, 'Price').focus();
    // The chips act on the first discount while Price is active.
    await tab(page, '30%', 'Discount 1, percent', '30%', 'Discount 2, percent', '20%');
    await tab(page, 'Tax rate, percent', 'Added at checkout', '+ Discount');
    await tab(page, '<Added at checkout', '<Tax rate, percent', '<20%', '<Discount 2, percent');
    await tab(page, '<30%', '<Discount 1, percent', '<30%', '<Price');
  });

  test('the chips are one stop, moved along with the arrows', async ({ page }) => {
    await open(page);
    await page.keyboard.type('80');
    await field(page, 'Price').focus();
    await tab(page, '10%');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(total(page)).toHaveValue('$68.00');
    await expect(chip(page, 15)).toBeFocused();
  });

  test('Enter still moves to the next value', async ({ page }) => {
    await open(page);
    await field(page, 'Price').focus();
    await page.keyboard.type('80');
    await page.keyboard.press('Enter');
    await expect(field(page, 'Discount 1, percent')).toBeFocused();
  });

  test('focus comes back after choosing a deal', async ({ page }) => {
    await open(page);
    await field(page, 'Price').focus();
    await page.keyboard.type('80');
    await button(page, '+ Deal').focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: /Buy 1, get 1 free/ }).focus();
    await page.keyboard.press('Enter');
    await expect(field(page, 'Price')).toBeFocused();
  });

  test('focus comes back after Menu, Share, Escape', async ({ page }) => {
    await open(page);
    await page.keyboard.type('80');
    await button(page, 'Menu').focus();
    await page.keyboard.press('Enter');
    await button(page, 'Share this receipt').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Share this receipt' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button(page, 'Menu')).toBeFocused();
  });

  test('focus stays after the swap', async ({ page }) => {
    await open(page, '/#v=1&c=USD&p=80&d=20p,10a');
    await field(page, 'Discount 1, percent').focus();
    const swap = page.locator('.swap');
    await swap.focus();
    await page.keyboard.press('Enter');
    await expect
      .poll(() => page.evaluate(() => !!document.activeElement!.closest('.lines')))
      .toBe(true);
  });
});

test.describe('screen readers hear what stands in the savings place', () => {
  test('more than the original price', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await total(page).tap();
    await keys(page, '90');
    await expect(spoken(page)).toHaveText('You pay $90.00. That’s more than the original price');
  });

  test('no saving with a deal', async ({ page }) => {
    await open(page, '/#v=1&c=USD&p=10&q=2&s=2x30');
    await field(page, 'Price').tap();
    await key(page, '5');
    await expect(spoken(page)).toContainText('No saving with this deal');
  });

  test('the nearest price, and something that can’t be pasted', async ({ page }) => {
    await open(page);
    await button(page, '+ Tax').tap();
    await keys(page, '8.25');
    await total(page).tap();
    await keys(page, '100.05');
    await expect(spoken(page)).toContainText('Nearest price. It comes to');
    await field(page, 'Price').tap();
    await page.evaluate(() => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text', 'abc');
      dispatchEvent(new ClipboardEvent('paste', { clipboardData, cancelable: true }));
    });
    await expect(spoken(page)).toContainText('That isn’t a number we can read');
  });
});

test('forced colours still show what is selected and pressed', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'WebKit has no forced colours to emulate');
  await page.emulateMedia({ forcedColors: 'active' });
  await open(page, '/#v=1&c=USD&p=80&d=30p');
  const look = (el: Element) => {
    const style = getComputedStyle(el);
    return `${style.backgroundColor} ${style.color}`;
  };
  expect(await chip(page, 30).evaluate(look)).not.toBe(await chip(page, 20).evaluate(look));
  expect(await page.locator('.lines .sel').evaluate(look)).not.toBe(
    await page.locator('.lines .row >> nth=1').evaluate(look),
  );
});

test('the top bar is not a second banner', async ({ page }) => {
  await open(page);
  const { violations } = await new AxeBuilder({ page })
    .withRules(['landmark-banner-is-top-level', 'landmark-no-duplicate-banner'])
    .analyze();
  expect(violations).toEqual([]);
});

test('a new receipt can take over from one that is scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  // With a mouse: the fault needs the click that a finger's early press replaces.
  await button(page, '+ Discount').click();
  // Each link draws a new receipt over the last one.
  for (const [link, lines] of [
    ['#v=1&c=VND&p=5000000&d=10a,20p,30a,40p,50a', 5],
    ['#v=1&c=USD&p=1', 0],
    ['#v=1&c=USD&p=80&d=10p,20p,30p,40p,50p&t=8a', 5],
    ['#v=1&c=USD&p=80&g=1x1x100', 0],
  ] as const) {
    await page.evaluate((hash) => (location.hash = hash), link);
    await expect(page.locator('[data-field^="d"]')).toHaveCount(lines);
    // Long enough for a late scroll event to arrive.
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
  }
});

test('the largest amounts fit 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, '/#v=1&c=USD&p=999999999.99&q=999&t=100a');
  await expect(total(page)).toHaveValue(/^\$1,997,999,999,980\./);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  for (const value of await page.locator('.lines .row > span:last-child, .pay b').all()) {
    const box = (await value.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  }
  expect(await collisions(page)).toEqual([]);
});

// Other systems draw the same font wider (Linux rounds each glyph up), so nothing may count on it.
for (const extra of [0, 0.5, 1]) {
  test(`huge amounts never collide, glyphs ${extra}px wider`, async ({ page }) => {
    await open(page, '/#v=1&c=USD&p=999999999.99&q=999&t=100a');
    await page.evaluate((px) => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(`.app .row.long, .app .total.long .pay { letter-spacing: ${px}px; }
        .app .total.long .pay b { letter-spacing: calc(-0.05em + ${px}px); }`);
      document.adoptedStyleSheets = [sheet];
    }, extra);
    for (const width of [320, 360, 390, 412, 430]) {
      await page.setViewportSize({ width, height: 700 });
      expect(await collisions(page), `${width}px`).toEqual([]);
    }
  });
}

/** Which of the price line's and the total's pieces of text overlap, or leave the screen. */
function collisions(page: Page) {
  return page.evaluate(() => {
    const found: string[] = [];
    const groups = [
      ['.lines .row .sizer', '.times button', '.lines .row > span:last-child'],
      ['.pay > span', '.pay small', '.pay b'],
    ];
    for (const group of groups) {
      const boxes = group.map((selector) => {
        const range = document.createRange();
        const element = document.querySelector(selector)!;
        // The label alone: the "each" line under or beside it is checked on its own.
        range.selectNodeContents(selector === '.pay > span' ? element.firstChild! : element);
        // The total's own box: its digits' text boxes are taller than its line of them.
        const box = selector === '.pay b' ? element : range;
        return { selector, box: box.getBoundingClientRect() };
      });
      boxes.forEach(({ selector, box }, i) => {
        if (box.left < 0 || box.right > innerWidth) found.push(`${selector} off screen`);
        for (const other of boxes.slice(i + 1)) {
          const x = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
          const y = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
          if (x > 0.5 && y > 0.5) found.push(`${selector} over ${other.selector}`);
        }
      });
    }
    return found;
  });
}

test('the focus ring shows on a chip that is already pressed', async ({ page }) => {
  await open(page, '/#v=1&c=USD&p=80&d=30p');
  await field(page, 'Price').focus();
  await page.keyboard.press('Tab');
  const pressed = page.locator('.chips [aria-pressed="true"]');
  await expect(pressed).toBeFocused();
  const [ring, fill] = await pressed.evaluate((chip) => {
    const style = getComputedStyle(chip);
    return [style.outlineColor, style.backgroundColor];
  });
  expect(ring).not.toBe(fill);
});

test('two tabs keep each other’s choices', async ({ page, context }) => {
  await open(page);
  const other = await context.newPage();
  await open(other);
  // The first tab remembers a tax rate, then the second a country.
  await button(page, '+ Tax').tap();
  await keys(page, '8.25');
  await other.getByRole('button', { name: /country and currency/ }).tap();
  await other.getByRole('searchbox').fill('France');
  await other.getByRole('button', { name: /France/ }).tap();
  const saved = await other.evaluate(() => JSON.parse(localStorage.getItem('dc.prefs.v1')!));
  expect(saved.country).toBe('FR');
  expect(saved.taxByCountry.US.rate).toBe('8.25');
});

test.describe('a reload keeps what leaving "You pay" would keep', () => {
  test('a total above the price leaves the discount', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await chip(page, 30).tap();
    await total(page).tap();
    await keys(page, '90');
    await reload(page);
    await expect(total(page)).toHaveValue('$56.00');
  });

  test('a percentage found stays a percentage', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await total(page).tap();
    await keys(page, '52');
    await expect(lines(page)).toContainText('off');
    await reload(page);
    await expect(field(page, 'Discount 1, percent')).toHaveValue('35%');
  });
});

test('a set for nothing survives a reload', async ({ page }) => {
  await open(page, '/#v=1&c=USD&p=40&q=2&s=2x0');
  await expect(total(page)).toHaveValue('$0.00');
  await reload(page);
  await expect(lines(page)).toContainText('2 for $0.00');
  await expect(total(page)).toHaveValue('$0.00');
});

test('an embedded calculator hears the keyboard after its keys are used', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sales-tax/');
  const app = page.locator('.embed').first().locator('.app');
  await page.locator('.embed').first().scrollIntoViewIfNeeded();
  await expect(app).toHaveAttribute('data-ready', '');
  await app.getByRole('textbox', { name: 'You pay' }).scrollIntoViewIfNeeded();
  await app.locator('.keys button').getByText('New', { exact: true }).click();
  await app.locator('.keys button').getByText('8', { exact: true }).click();
  await page.keyboard.type('0');
  await expect(app.getByRole('textbox', { name: 'Price' })).toHaveValue('$80');
});

test.describe('a language written right to left', () => {
  test.use({ locale: 'fa-IR', timezoneId: 'Asia/Tehran' });

  test('has one set of digits, and amounts that keep to themselves', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await page.locator('.chips button').nth(5).tap();
    const text = await page.locator('.paper').innerText();
    expect(text).not.toMatch(/[\u0660-\u0669\u06f0-\u06f9]/);
    expect(await page.locator('.save').textContent()).toContain('\u2068');
  });
});

test('a first visit downloads only the JavaScript the size check counts', async ({ page }) => {
  const fetched: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.endsWith('.js')) fetched.push(pathname);
  });
  await open(page);
  // Through to idle, when the sheets used to be fetched.
  await page.waitForLoadState('networkidle');
  await page.evaluate(
    () => new Promise((done) => (window.requestIdleCallback ?? setTimeout)(done)),
  );
  await page.waitForLoadState('networkidle');
  // Only WebKit tells the page about the service worker's own file, so it is left out of both.
  const scripts = (paths: string[]) => [...new Set(paths)].filter((p) => p !== '/sw.js').sort();
  const counted = measure('dist').rows.filter((row) => row.type === 'js');
  expect(scripts(fetched)).toEqual(scripts(counted.map((row) => row.path)));
  // The first touch brings the rest, before the sheet is needed.
  await button(page, 'Menu').tap();
  await expect(page.getByRole('dialog')).toBeVisible();
});
