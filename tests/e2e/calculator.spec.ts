// The calculator screen, against the built site, so the Content-Security-Policy applies.
import { expect, type Browser, type Locator, type Page } from '@playwright/test';
import { test } from './problems';

test.use({ locale: 'en-US', timezoneId: 'America/New_York' });

async function open(page: Page, path = '/') {
  await page.goto(path);
  await expect(page.locator('.app[data-ready]')).toBeVisible();
}

const key = (page: Page, name: string) =>
  page.locator('.keys button').getByText(name, { exact: true }).tap();
async function keys(page: Page, text: string) {
  for (const char of text) await key(page, char);
}
const chip = (page: Page, percent: number) =>
  page.locator('.chips').getByRole('button', { name: `${percent}%`, exact: true }).tap();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).tap();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).tap();
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const total = (page: Page) => field(page, 'You pay');
const under = (page: Page) => page.locator('.under');
const lines = (page: Page) => page.locator('.lines');

/** "$80, 30% off, extra 20%, 8.25% tax", vector 2. */
async function vector2(page: Page) {
  await keys(page, '80');
  await chip(page, 30);
  await button(page, '+ Discount');
  await keys(page, '20');
  await button(page, '+ Tax');
  await keys(page, '8.25');
}

async function pick(page: Page, country: string) {
  await page.locator('.bar button').first().tap();
  await page.getByRole('searchbox', { name: 'Search countries' }).fill(country);
  await page.locator('.countries .row').filter({ hasText: country }).first().tap();
}

test.describe('the sum', () => {
  test('price and discount take three taps', async ({ page }) => {
    await open(page);
    await expect(total(page)).toHaveValue('$0.00');
    await expect(under(page)).toHaveText('Type the price, then tap a discount');
    await keys(page, '80');
    await chip(page, 30);
    await expect(total(page)).toHaveValue('$56.00');
    await expect(under(page)).toHaveText('You save $24.00, 30% off');
    await expect(field(page, 'Price')).toHaveValue('$80');
  });

  test('vector 2: stacked discounts and added tax', async ({ page }) => {
    await open(page);
    await vector2(page);
    await expect(total(page)).toHaveValue('$48.50');
    await expect(under(page)).toHaveText('You save $35.20, 44% off');
    await expect(lines(page)).toContainText('on $44.80');
    await expect(lines(page)).toContainText('+$3.70');
    await expect(lines(page)).toContainText('−$11.20');
  });

  test('chips replace, switch off, and only "+ Discount" adds a line', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await chip(page, 30);
    await chip(page, 20);
    await expect(total(page)).toHaveValue('$64.00');
    await expect(lines(page).locator('[data-field^="d"]')).toHaveCount(1);
    await chip(page, 20);
    await expect(total(page)).toHaveValue('$80.00');
    await expect(lines(page).locator('[data-field^="d"]')).toHaveCount(0);
    await chip(page, 30);
    // The next item: digits replace the price, the discount stays.
    await keys(page, '50');
    await expect(total(page)).toHaveValue('$35.00');
  });

  test('custom percent, then money off', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await button(page, '+ Discount');
    await keys(page, '33');
    await expect(total(page)).toHaveValue('$53.60');
    await button(page, 'Percent or amount');
    await expect(total(page)).toHaveValue('$47.00');
    await expect(field(page, 'Discount 1, amount')).toHaveValue('$33.00');
  });

  test('vectors 5 and 6: the order matters and can be swapped', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await chip(page, 20);
    await button(page, '+ Discount');
    await button(page, 'Percent or amount');
    await keys(page, '10');
    await expect(total(page)).toHaveValue('$54.00');
    await expect(under(page)).toHaveText('You save $26.00, 32.5% off');
    const swap = page.locator('.swap');
    await expect(swap).toContainText('$56.00');
    await swap.tap();
    await expect(total(page)).toHaveValue('$56.00');
    await expect(swap).toContainText('$54.00');
  });

  test('five discounts: the total and the keys never move', async ({ page }) => {
    await open(page);
    await keys(page, '200');
    const where = async () => [
      await page.locator('.pay').boundingBox(),
      await page.locator('.keys').boundingBox(),
    ];
    const before = await where();
    for (const value of ['30', '20', '10', '5', '5']) {
      await button(page, '+ Discount');
      await keys(page, value);
      expect(await where()).toEqual(before);
    }
    await expect(page.getByRole('button', { name: '+ Discount' })).toHaveCount(0);
    await button(page, '+ Tax');
    await keys(page, '8.25');
    expect(await where()).toEqual(before);
  });

  test('delete removes a digit, then clears, then removes the line', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await button(page, '+ Discount');
    await keys(page, '25');
    await button(page, 'Delete digit');
    await expect(field(page, 'Discount 1, percent')).toHaveValue('2');
    await button(page, 'Delete digit');
    await button(page, 'Remove discount');
    await expect(lines(page).locator('[data-field^="d"]')).toHaveCount(0);
  });

  test('New clears, and Undo brings it back', async ({ page }) => {
    await open(page);
    await vector2(page);
    await key(page, 'New');
    await expect(total(page)).toHaveValue('$0.00');
    await expect(under(page)).toContainText('Receipt cleared');
    await button(page, 'Undo');
    await expect(total(page)).toHaveValue('$48.50');
  });
});

test.describe('tax and countries', () => {
  test('US: off, asked once, and remembered per country', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await chip(page, 30);
    await button(page, '+ Tax');
    await expect(under(page)).toHaveText('Your rate is on any recent receipt');
    await expect(field(page, 'Tax rate, percent')).toHaveValue('');
    await keys(page, '8.25');
    await expect(total(page)).toHaveValue('$60.62');
    await pick(page, 'France');
    await expect(lines(page)).toContainText('Includes 20% tax');
    await expect(total(page)).toHaveValue('€56.00');
    await pick(page, 'United States');
    await expect(total(page)).toHaveValue('$60.62');
    await field(page, 'Tax rate, percent').tap();
    await radio(page, 'No tax');
    await expect(total(page)).toHaveValue('$56.00');
    await button(page, '+ Tax');
    await expect(total(page)).toHaveValue('$60.62');
    await field(page, 'Price').tap();
    await page.reload();
    await expect(total(page)).toHaveValue('$60.62');
  });

  test.describe('France', () => {
    test.use({ timezoneId: 'Europe/Paris' });

    test('vector 3: the quiet line, and without tax when tapped', async ({ page }) => {
      await open(page);
      await keys(page, '80');
      await chip(page, 30);
      await button(page, '+ Discount');
      await keys(page, '20');
      await expect(total(page)).toHaveValue('€44.80');
      const tax = lines(page).locator('.row.quiet');
      await expect(tax).toContainText('€7.47');
      await tax.tap();
      await expect(lines(page)).toContainText('Without tax');
      await expect(lines(page)).toContainText('€37.33');
      await expect(page.getByRole('radio', { name: 'In the price' })).toBeChecked();
    });
  });

  test.describe('Japan', () => {
    test.use({ timezoneId: 'Asia/Tokyo' });

    test('vector 8: no decimals, no decimal key', async ({ page }) => {
      await open(page);
      await expect(page.locator('.keys button[disabled]')).toHaveCount(1);
      await keys(page, '1980');
      await chip(page, 20);
      await expect(total(page)).toHaveValue('¥1,584');
      await expect(lines(page)).toContainText('¥144');
    });
  });

  test.describe('Kuwait', () => {
    test.use({ timezoneId: 'Asia/Kuwait' });

    test('vector 9: three decimals', async ({ page }) => {
      await open(page);
      await keys(page, '12.75');
      await chip(page, 15);
      await expect(total(page)).toHaveValue(/^KWD\s10\.837$/);
    });
  });

  test.describe('India', () => {
    test.use({ timezoneId: 'Asia/Kolkata', locale: 'en-IN' });

    test('vector 10: included without a rate until one is typed', async ({ page }) => {
      await open(page);
      await keys(page, '129999');
      await button(page, '+ Discount');
      await keys(page, '12');
      await button(page, 'Tax included');
      await keys(page, '18');
      await expect(total(page)).toHaveValue('₹1,14,399.12');
      await expect(lines(page)).toContainText('₹17,450.71');
    });
  });

  test.describe('Canada', () => {
    test.use({ timezoneId: 'America/Toronto' });

    test('asks for the province once', async ({ page }) => {
      await open(page);
      await keys(page, '100');
      await chip(page, 25);
      await button(page, '+ Tax');
      await page.getByRole('button', { name: /Quebec/ }).tap();
      await expect(total(page)).toHaveValue('$86.23');
      await field(page, 'Tax rate, percent').tap();
      await radio(page, 'No tax');
      await button(page, '+ Tax');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(total(page)).toHaveValue('$86.23');
    });
  });

  test('country search matches name, currency and code', async ({ page }) => {
    await open(page);
    await page.locator('.bar button').first().tap();
    const search = page.getByRole('searchbox', { name: 'Search countries' });
    const rows = page.locator('.countries .row');
    for (const [text, name] of [
      ['japan', 'Japan'],
      ['JPY', 'Japan'],
      ['yen', 'Japan'],
      ['cote', 'Côte d’Ivoire'],
      ['CH', 'Switzerland'],
    ] as const) {
      await search.fill(text);
      await expect(rows.filter({ hasText: name }).first()).toBeVisible();
    }
    await search.fill('zzzz');
    await expect(page.getByText('No country matches that')).toBeVisible();
  });
});

test.describe('working backwards', () => {
  test('R1: what percent off is that?', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await total(page).tap();
    await expect(page.getByRole('radio', { name: 'Find % off' })).toBeChecked();
    await keys(page, '52');
    await expect(field(page, 'Discount 1, percent')).toHaveValue('= 35%');
    await expect(under(page)).toHaveText('You save $28.00, 35% off');
    // Tapping the worked-out value makes it ordinary.
    await field(page, 'Discount 1, percent').tap();
    await expect(field(page, 'Discount 1, percent')).toHaveValue('35%');
    await expect(total(page)).toHaveValue('$52.00');
  });

  test('R2: the original price', async ({ page }) => {
    await open(page);
    await button(page, '+ Discount');
    await keys(page, '35');
    await total(page).tap();
    await expect(page.getByRole('radio')).toHaveCount(1);
    await keys(page, '52');
    await expect(field(page, 'Price')).toHaveValue('= $80.00');
    await key(page, 'Next');
    await expect(field(page, 'Price')).toHaveValue('$80.00');
    await expect(total(page)).toHaveValue('$52.00');
  });

  test('R3 and R5: with tax, exact and nearest', async ({ page }) => {
    await open(page);
    await button(page, '+ Discount');
    await keys(page, '30');
    await button(page, '+ Tax');
    await keys(page, '8.25');
    await total(page).tap();
    await keys(page, '100');
    await expect(field(page, 'Price')).toHaveValue('= $131.97');
    await field(page, 'Discount 1, percent').tap();
    await button(page, 'Clear');
    await button(page, 'Remove discount');
    await field(page, 'Price').tap();
    await button(page, 'Clear');
    await total(page).tap();
    await keys(page, '100.05');
    await expect(field(page, 'Price')).toHaveValue('≈ $92.42');
    await expect(under(page)).toHaveText('Nearest price. It comes to $100.04');
  });

  test('R4: percent off with tax added', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await button(page, '+ Tax');
    await keys(page, '8.25');
    await total(page).tap();
    await keys(page, '56.29');
    await expect(field(page, 'Discount 1, percent')).toHaveValue('= 35%');
  });

  test('too high, and 100% off', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await total(page).tap();
    await keys(page, '95');
    await expect(under(page)).toHaveText('That’s more than the original price');
    await expect(lines(page)).toContainText('None');
    await field(page, 'Price').tap();
    await button(page, '+ Discount');
    await keys(page, '100');
    await total(page).tap();
    await expect(page.getByRole('radio', { name: 'Find original price' })).toBeDisabled();
  });
});

test.describe('deals', () => {
  const deal = async (page: Page, name: string) => {
    await button(page, '+ Deal');
    await page.getByRole('button', { name }).tap();
  };

  test('vector 17: deal, discount and tax', async ({ page }) => {
    await open(page);
    await keys(page, '40');
    await deal(page, 'Buy 1, get 1 half price');
    await expect(total(page)).toHaveValue('$60.00');
    await chip(page, 10);
    await button(page, '+ Tax');
    await keys(page, '8.25');
    await expect(total(page)).toHaveValue('$58.46');
    await expect(page.locator('.total')).toContainText('$29.23 each');
    await expect(under(page)).toHaveText('You save $26.00, 32.5% off');
    await expect(lines(page)).toContainText('Extra');
    await expect(page.getByRole('button', { name: '+ Deal' })).toHaveCount(0);
  });

  test('two for a set price, and no saving', async ({ page }) => {
    await open(page);
    await keys(page, '18');
    await deal(page, '2 for a set price');
    await keys(page, '30');
    await expect(total(page)).toHaveValue('$30.00');
    await button(page, 'Done');
    await field(page, 'Price').tap();
    await keys(page, '14');
    await expect(total(page)).toHaveValue('$28.00');
    await expect(under(page)).toHaveText('No saving with this deal');
  });

  test('your own deal, and just several items', async ({ page }) => {
    await open(page);
    await keys(page, '15');
    await deal(page, 'Another deal');
    await field(page, 'How many you’re buying').tap();
    await keys(page, '5');
    await expect(total(page)).toHaveValue('$60.00');
    await button(page, 'Remove deal');
    await expect(total(page)).toHaveValue('$15.00');
    await deal(page, 'No deal, just more than one');
    await keys(page, '3');
    await button(page, 'Done');
    await expect(total(page)).toHaveValue('$45.00');
    await button(page, 'How many: 3. Change');
    await expect(field(page, 'How many you’re buying')).toBeVisible();
  });
});

test.describe('keyboard, paste and soft keyboards', () => {
  test('works with a keyboard alone', async ({ page }) => {
    await open(page);
    await page.keyboard.type('80');
    await page.keyboard.press('Enter');
    await page.keyboard.type('30');
    await expect(total(page)).toHaveValue('$56.00');
    await page.keyboard.press('%');
    await expect(total(page)).toHaveValue('$50.00');
    await page.keyboard.press('%');
    await expect(total(page)).toHaveValue('$56.00');

    // Tab reaches the values and the controls, and a focused value is the one being edited.
    await field(page, 'Price').focus();
    await page.keyboard.type('90');
    await expect(total(page)).toHaveValue('$63.00');
    await page.keyboard.press('Backspace');
    await expect(total(page)).toHaveValue('$6.30');
    await page.keyboard.press('Enter');
    await expect(field(page, 'Discount 1, percent')).toBeFocused();

    const menu = page.getByRole('button', { name: 'Menu' });
    await menu.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('.sheet'))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(menu).toBeFocused();

    await field(page, 'Price').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('.chips [tabindex="0"]')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(field(page, 'Discount 1, percent')).toBeFocused();
    await expect(page.locator('.lines .box:has(input:focus)').locator('..')).not.toHaveCSS(
      'outline-style',
      'none',
    );
  });

  const paste = (page: Page, text: string) =>
    page.evaluate((value) => {
      const data = new DataTransfer();
      data.setData('text', value);
      const event = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true });
      document.body.dispatchEvent(event);
    }, text);

  test('pastes both number formats', async ({ page }) => {
    await open(page);
    await paste(page, '$1,299.00');
    await expect(total(page)).toHaveValue('$1,299.00');
    await paste(page, '1.299,50 €');
    await expect(total(page)).toHaveValue('$1,299.50');
    await paste(page, 'about ten');
    await expect(under(page)).toHaveText('That isn’t a number we can read');
  });

  test('takes input from a keyboard that sends no key events', async ({ page }) => {
    await open(page);
    const price = field(page, 'Price');
    await price.focus();
    // What a composing Android keyboard does: the value changes, then "input" fires.
    await price.evaluate((input: HTMLInputElement) => {
      for (const char of '75') {
        input.value += char;
        input.dispatchEvent(new InputEvent('input', { bubbles: true, data: char }));
      }
    });
    await expect(price).toHaveValue('$75');
    await price.evaluate((input: HTMLInputElement) => {
      input.dispatchEvent(
        new InputEvent('beforeinput', {
          bubbles: true,
          cancelable: true,
          inputType: 'insertText',
          data: '9',
        }),
      );
    });
    await expect(price).toHaveValue('$759');
    await expect(price).toHaveAttribute('inputmode', 'none');
    await expect(page.locator('input[type="number"]')).toHaveCount(0);
  });

  test('rapid taps neither drop nor double digits', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ hasTouch: true, baseURL });
    const page = await context.newPage();
    await open(page);
    const at = async (name: string) => {
      const box = (await page.locator('.keys button').getByText(name, { exact: true }).boundingBox())!;
      return [box.x + box.width / 2, box.y + box.height / 2] as const;
    };
    const spots = [];
    for (const digit of '123456789') spots.push(await at(digit));
    for (const [x, y] of spots) await page.touchscreen.tap(x, y);
    await expect(field(page, 'Price')).toHaveValue('$123,456,789');

    // Two fingers: the second lands before the first lifts.
    for (let i = 0; i < 3; i++) await button(page, 'Delete digit');
    await page.evaluate(() => {
      const [one, two] = [...document.querySelectorAll('.keys button')];
      const send = (node: Element, type: string, id: number) =>
        node.dispatchEvent(new PointerEvent(type, { pointerId: id, button: 0, bubbles: true, cancelable: true }));
      send(one!, 'pointerdown', 1);
      send(two!, 'pointerdown', 2);
      send(one!, 'pointerup', 1);
      send(two!, 'pointerup', 2);
    });
    await expect(field(page, 'Price')).toHaveValue('$12,345,612');
    await context.close();
  });
});

test.describe('memory and links', () => {
  test('restores within an hour, not after', async ({ page }) => {
    await open(page);
    await vector2(page);
    await page.reload();
    await expect(total(page)).toHaveValue('$48.50');
    await page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('dc.calc.v1')!);
      saved.time -= 61 * 60 * 1000;
      localStorage.setItem('dc.calc.v1', JSON.stringify(saved));
    });
    await page.reload();
    await expect(total(page)).toHaveValue('$0.00');
    // Country and tax are still remembered.
    await keys(page, '10');
    await expect(field(page, 'Tax rate, percent')).toHaveValue('8.25%');
  });

  test('works with storage blocked', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
    });
    await open(page);
    await vector2(page);
    await expect(total(page)).toHaveValue('$48.50');
  });

  test('a shared link applies, leaves the address and saves no preference', async ({ page }) => {
    await open(page, '/#v=1&c=EUR&p=80&d=30p,20p&t=20i');
    await expect(total(page)).toHaveValue('€44.80');
    expect(new URL(page.url()).hash).toBe('');
    const prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('dc.prefs.v1')!));
    expect(prefs.country).toBeNull();
    expect(prefs.taxByCountry).toEqual({});
    await page.evaluate(() => (location.hash = '#v=1&c=USD&p=80&d=30p'));
    await expect(total(page)).toHaveValue('$56.00');
    await expect.poll(() => new URL(page.url()).hash).toBe('');
  });

  test('shares a link and the text receipt, with copying by hand as the last resort', async ({ page }) => {
    await page.addInitScript(() => {
      const shared: string[] = [];
      Object.assign(window, { shared });
      Object.defineProperty(navigator, 'share', { value: async (data: { url: string }) => void shared.push(data.url) });
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async () => Promise.reject(new Error('no')) },
      });
    });
    await open(page);
    await vector2(page);
    await button(page, 'Menu');
    await page.getByRole('button', { name: 'Share this receipt' }).tap();
    await expect(page.locator('.slip')).toContainText('You save $35.20, 44% off');
    await button(page, 'Send link');
    const shared = await page.evaluate(() => (window as unknown as { shared: string[] }).shared);
    expect(shared[0]).toMatch(/\/#v=1&c=USD&p=80&d=30p,20p&t=8\.25a$/);
    await button(page, 'Copy as text');
    await expect(page.locator('textarea')).toHaveValue(/Price\s+\$80\.00\n/);
    await expect(page.locator('textarea')).toBeFocused();
  });

  test('suggests the Home Screen from the second visit, once', async ({ page }) => {
    await open(page);
    const hint = page.locator('.hint');
    await expect(hint).toHaveCount(0);
    await page.reload();
    await expect(hint).toBeVisible();
    await button(page, 'No thanks');
    await expect(hint).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.app[data-ready]')).toBeVisible();
    await expect(hint).toHaveCount(0);
  });

  test('says when it is offline', async ({ page, context }) => {
    await open(page);
    await context.setOffline(true);
    await expect(page.getByText('Offline', { exact: true })).toBeVisible();
    await context.setOffline(false);
    await expect(page.getByText('Offline', { exact: true })).toHaveCount(0);
  });
});

test.describe('when the sheets can’t be fetched', () => {
  // Their own contexts: the failed request is meant to be on the console.
  async function blocked(browser: Browser, baseURL: string | undefined) {
    const context = await browser.newContext({ baseURL, serviceWorkers: 'block' });
    const net = { down: true };
    await context.route('**/Sheets*.js*', (route) => (net.down ? route.abort() : route.continue()));
    const page = await context.newPage();
    // No preloading when idle: the first request is the tap's.
    await page.addInitScript(() => (window.requestIdleCallback = () => 0));
    await open(page);
    return { context, page, net };
  }

  test('the next tap tries again, and works', async ({ browser, baseURL }) => {
    const { context, page, net } = await blocked(browser, baseURL);
    await keys(page, '80');
    await button(page, 'Menu');
    await expect(page.locator('.under')).toContainText('That didn’t open');
    net.down = false;
    await button(page, 'Menu');
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
    await button(page, 'Close');
    await expect(page.locator('.under')).not.toContainText('That didn’t open');
    await context.close();
  });

  test('says so in one sentence and keeps calculating', async ({ browser, baseURL }) => {
    const { context, page } = await blocked(browser, baseURL);
    await keys(page, '80');
    for (const open of [
      () => button(page, 'Menu'),
      () => page.locator('.bar button').first().tap(),
      () => button(page, '+ Deal'),
    ]) {
      await open();
      await expect(page.locator('.under')).toHaveText(
        'That didn’t open. Check your connection and tap again.',
      );
      await expect(page.locator('.keys')).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    await chip(page, 30);
    await expect(total(page)).toHaveValue('$56.00');
    await expect(page.locator('.under')).toHaveText('You save $24.00, 30% off');
    await context.close();
  });
});

test.describe('chips and keys', () => {
  /** Whether the pressed chip is wholly inside the strip. */
  const shown = (page: Page) =>
    page.evaluate(() => {
      const strip = document.querySelector('.chips')!.getBoundingClientRect();
      const chip = document.querySelector('.chips .on')!.getBoundingClientRect();
      return chip.left >= strip.left - 0.5 && chip.right <= strip.right + 0.5;
    });
  const scrolled = (page: Page) => page.locator('.chips').evaluate((el) => Math.round(el.scrollLeft));

  for (const motion of ['reduce', 'no-preference'] as const) {
    test(`the pressed chip comes into view, motion: ${motion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: motion });
      await open(page, '/#v=1&c=USD&p=80&d=75p,5p');
      await expect.poll(() => shown(page)).toBe(true);
      await field(page, 'Discount 2, percent').tap();
      await expect.poll(() => shown(page)).toBe(true);
      await field(page, 'Discount 1, percent').tap();
      await expect.poll(() => shown(page)).toBe(true);
      expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
    });
  }

  test('the strip stays put while a number is typed', async ({ page }) => {
    await open(page);
    await keys(page, '80');
    await button(page, '+ Discount');
    const before = await scrolled(page);
    // 7% is no chip; 75% is one, out of view.
    await keys(page, '75');
    await expect(page.locator('.chips .on')).toHaveText('75%');
    expect(await scrolled(page)).toBe(before);
  });

  test('keys never take focus, and native paste works', async ({ page }) => {
    await open(page);
    const price = field(page, 'Price');
    await price.focus();
    await keys(page, '125');
    await expect(price).toBeFocused();
    await button(page, 'Delete digit');
    await expect(price).toHaveValue('$12');
    await expect(price).toBeFocused();

    // Copy from a real selection, then paste with the keyboard.
    await page.evaluate(() => {
      const source = document.createElement('textarea');
      source.value = '1,299.00';
      document.body.append(source);
      source.select();
    });
    await page.keyboard.press('ControlOrMeta+c');
    await page.evaluate(() => document.querySelector('body > textarea')!.remove());
    await price.focus();
    await page.keyboard.press('ControlOrMeta+v');
    await expect(total(page)).toHaveValue('$1,299.00');
  });

  test('“Add to Home Screen” opens the help on that section', async ({ page }) => {
    await open(page);
    await button(page, 'Menu');
    await page.getByRole('button', { name: 'Add to Home Screen' }).tap();
    await expect(page).toHaveURL(/\/help\/#install$/);
    await expect(page.getByRole('heading', { name: 'Adding it to your phone' })).toBeInViewport();
  });

  test('the dev keypad page is not in the built site', async ({ request }) => {
    expect((await request.get('/dev/keypad/')).status()).toBe(404);
  });
});

// The flows above are touch taps. These are the other half: what a tap must not do, and a mouse.
test.describe('touch and mouse', () => {
  const focused = (page: Page) =>
    page.evaluate(() => document.activeElement?.getAttribute('data-field') ?? '');

  for (const how of ['tap', 'click'] as const) {
    test(`a ${how} on any control leaves focus with the value being edited`, async ({ page }) => {
      await open(page);
      const press = (locator: Locator) => locator[how]();
      const named = (name: string) => press(page.getByRole('button', { name, exact: true }));
      await press(field(page, 'Price'));
      await keys(page, '80');
      expect(await focused(page)).toBe('price');

      // Chips, adds, lines, the swap and the switches above the keys.
      await press(page.locator('.chips').getByRole('button', { name: '20%', exact: true }));
      await expect(total(page)).toHaveValue('$64.00');
      expect(await focused(page)).toBe('price');
      await named('+ Discount');
      await named('Percent or amount');
      await keys(page, '10');
      await expect(total(page)).toHaveValue('$54.00');
      await press(page.locator('.swap'));
      await expect(total(page)).toHaveValue('$56.00');
      expect(await focused(page)).toMatch(/^d\d+$/);
      await named('+ Tax');
      await keys(page, '10');
      await press(page.getByRole('radio', { name: 'In the price' }));
      await expect(total(page)).toHaveValue('$56.00');
      expect(await focused(page)).toBe('tax');
      await press(page.getByRole('radio', { name: 'Added at checkout' }));
      await expect(total(page)).toHaveValue('$61.60');
      await press(page.locator('.lines .row').first().locator('span').first());
      expect(await focused(page)).toBe('price');
      await named('New');
      await named('Undo');
      await expect(total(page)).toHaveValue('$61.60');
      expect(await focused(page)).toBe('price');
    });
  }

  test('works with a mouse: chips, reverse, a deal and the menu', async ({ page }) => {
    await open(page);
    await page.locator('.keys button').getByText('8', { exact: true }).click();
    await page.locator('.keys button').getByText('0', { exact: true }).click();
    await page.locator('.chips').getByRole('button', { name: '30%', exact: true }).click();
    await expect(total(page)).toHaveValue('$56.00');
    await total(page).click();
    await page.getByRole('radio', { name: 'Find original price' }).click();
    await page.getByRole('button', { name: '+ Deal', exact: true }).click();
    await page.getByRole('button', { name: 'Buy 1, get 1 free' }).click();
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('a swipe along the chips scrolls them and presses none', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Playwright can only swipe in Chromium');
    await open(page);
    await keys(page, '80');
    const strip = page.locator('.chips');
    const before = await strip.evaluate((el) => el.scrollLeft);
    const box = (await strip.getByRole('button', { name: '30%', exact: true }).boundingBox())!;
    // There has to be somewhere to go, or the last check would mean nothing.
    expect(await strip.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(before + 50);
    // A finger, event by event: Chromium's synthesized scroll gesture does nothing on Linux.
    const session = await page.context().newCDPSession(page);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 8; step++) {
      // The pause is part of the gesture, not a wait for the page.
      await page.waitForTimeout(20);
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x - step * 15, y }],
      });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => strip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before + 50);
    await expect(page.locator('.chips .on')).toHaveCount(0);
    await expect(total(page)).toHaveValue('$80.00');
  });
});
