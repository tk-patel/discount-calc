import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const pages = [
  '/help/',
  '/stacked-discounts/',
  '/sales-tax/',
  '/bogo/',
  '/privacy/',
  '/404.html',
];

/** Console errors, uncaught errors and blocked-by-CSP events. */
async function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', (message) => {
    // The 404 page is meant to arrive with status 404.
    if (message.type() === 'error' && !(page.url().includes('404') && /404/.test(message.text())))
      problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.exposeFunction('reportViolation', (text: string) => problems.push(text));
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (event) => {
      const report = (window as unknown as { reportViolation: (text: string) => void })
        .reportViolation;
      report(`CSP blocked ${event.violatedDirective} ${event.blockedURI}`);
    }),
  );
  return problems;
}

for (const path of pages) {
  test.describe(path, () => {
    for (const colorScheme of ['light', 'dark'] as const) {
      test(`loads cleanly and passes axe, ${colorScheme}`, async ({ page }) => {
        const problems = await watch(page);
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(violations).toEqual([]);
        expect(problems).toEqual([]);
      });
    }

    test('fits 320px, also with 200% text, with 16px body text', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const overflow = () =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
      expect(await overflow()).toBeLessThanOrEqual(0);

      const small = await page.$$eval(
        'main :is(p, li, dt, dd, figcaption, a)',
        (elements) =>
          // The embedded calculator keeps its own sizes; it isn't the article's text.
          elements.filter(
            (element) =>
              !element.closest('.app') && parseFloat(getComputedStyle(element).fontSize) < 16,
          ).length,
      );
      expect(small).toBe(0);

      // Set through the CSSOM, which the page's CSP allows.
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
      expect(await overflow()).toBeLessThanOrEqual(0);
    });

    test('has the head tags, and its internal links resolve', async ({ page, request }) => {
      await page.goto(path);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page).toHaveTitle(/ · Discount Calculator$/);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
      await expect(page.locator('meta[name="theme-color"]')).toHaveCount(2);

      const hrefs = await page.$$eval('a[href], link[href]', (elements) =>
        elements.map((element) => element.getAttribute('href') ?? ''),
      );
      const local = hrefs.filter((href) => href.startsWith('/'));
      expect(local).toContain('/');
      for (const href of new Set(local.map((value) => value.split('#')[0]!))) {
        expect((await request.get(href)).status(), href).toBe(200);
      }
    });

    test('has a strict CSP', async ({ page }) => {
      await page.goto(path);
      const policy = await page
        .locator('meta[http-equiv="content-security-policy"]')
        .getAttribute('content');
      expect(policy).toContain("default-src 'none'");
      expect(policy).toMatch(/script-src 'self'( 'sha256-[^']+')*;/);
      expect(policy).not.toMatch(/unsafe-eval|https?:/);
    });
  });
}

// PLAN.md section 5: the numbers of vectors 2, 4, 3 and 12 to 15, as shown on the guide pages.
const examples: Record<string, { receipts: string[][]; links: string[] }> = {
  '/stacked-discounts/': {
    receipts: [['$80.00', '−$24.00', '−$11.20', '+$3.70', '$48.50', 'You save $35.20, 44% off']],
    links: ['/#v=1&c=USD&p=80&d=30p,20p&t=8.25a'],
  },
  '/sales-tax/': {
    receipts: [
      ['$79.99', '−$24.00', '+$4.97', '$60.96', 'You save $24.00, 30% off'],
      ['€80.00', '−€24.00', '−€11.20', '€7.47', '€37.33', '€44.80', 'You save €35.20, 44% off'],
    ],
    links: ['/#v=1&c=USD&p=79.99&d=30p&t=8.875a', '/#v=1&c=EUR&p=80&d=30p,20p&t=20i'],
  },
  '/bogo/': {
    receipts: [
      ['$80.00', '−$20.00', '$60.00', 'You save $20.00, 25% off. That is $30.00 each.'],
      ['$45.00', '−$15.00', '$30.00', 'You save $15.00, 33.3% off. That is $10.00 each.'],
      ['$36.00', '−$6.00', '$30.00', 'You save $6.00, 16.7% off. That is $15.00 each.'],
      ['$54.00', '−$6.00', '$48.00', 'You save $6.00, 11.1% off. That is $16.00 each.'],
    ],
    links: [
      '/#v=1&c=USD&p=40&q=2&g=1x1x50',
      '/#v=1&c=USD&p=15&q=3&g=2x1x100',
      '/#v=1&c=USD&p=18&q=2&s=2x30',
      '/#v=1&c=USD&p=18&q=3&s=2x30',
    ],
  },
};

for (const [path, { receipts, links }] of Object.entries(examples)) {
  test(`${path} worked examples have the right numbers and links`, async ({ page }) => {
    await page.goto(path);
    const shown = await page
      .locator('.example')
      .evaluateAll((figures) =>
        figures.map((figure) =>
          [...figure.querySelectorAll('dd, p')].map((element) => element.textContent!.trim()),
        ),
      );
    expect(shown).toEqual(receipts);
    const hrefs = await page
      .locator('[data-calculator-slot] a')
      .evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href')));
    expect(hrefs).toEqual(links);
  });
}

test('an unknown address shows the 404 page', async ({ page }) => {
  const response = await page.goto('/no-such-page/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});

test('manifest and icons are complete and match the theme colour', async ({ page, request }) => {
  await page.goto('/help/');
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ id: '/', start_url: '/', display: 'standalone' });
  const till = await page
    .locator('meta[name="theme-color"][media*="light"]')
    .getAttribute('content');
  expect(manifest.theme_color).toBe(till);
  expect(manifest.background_color).toBe(till);

  const images: [string, number, number][] = [
    ...manifest.icons.map((icon: { src: string; sizes: string }) => {
      const [width, height] = icon.sizes.split('x').map(Number);
      return [icon.src, width!, height!] as [string, number, number];
    }),
    ['/apple-touch-icon.png', 180, 180],
    ['/icons/favicon-32.png', 32, 32],
    ['/og.png', 1200, 630],
  ];
  for (const [src, width, height] of images) {
    const png = await (await request.get(src)).body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], src).toEqual([width, height]);
  }
});

test('robots and sitemap list public pages only, and never a made-up domain', async ({
  request,
}) => {
  const robots = await (await request.get('/robots.txt')).text();
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(robots).toContain('User-agent: *');
  expect(sitemap).not.toContain('/dev/');
  expect(sitemap).not.toContain('404');

  const site = process.env.PUBLIC_SITE_URL;
  if (site) {
    expect(robots).toContain(`Sitemap: ${new URL('/sitemap.xml', site).href}`);
    expect(sitemap).toContain(`<loc>${new URL('/privacy/', site).href}</loc>`);
  } else {
    expect(robots).not.toContain('Sitemap:');
    expect(sitemap).not.toContain('<loc>');
  }
});

test('host headers file sets the protections a meta tag cannot', () => {
  const headers = readFileSync('public/_headers', 'utf8').replace(/^#.*$/gm, '');
  for (const line of [
    "Content-Security-Policy: frame-ancestors 'none'",
    'X-Content-Type-Options: nosniff',
    'Referrer-Policy:',
    'Permissions-Policy:',
    'Cross-Origin-Opener-Policy: same-origin',
    'no-transform',
    'Strict-Transport-Security: max-age=31536000',
    'immutable',
  ])
    expect(headers).toContain(line);
  expect(headers).not.toContain('preload');

  // no-transform stops the host writing scripts into pages, and stops compression too, so it is
  // on /* (an unknown address can be anything) and taken off every file that isn't a page.
  const rules = new Map(
    headers
      .split(/\n(?=\/)/)
      .map((rule) => rule.split('\n'))
      .map(([path, ...lines]) => [path!.trim(), lines.map((line) => line.trim()).filter(Boolean)]),
  );
  const cache = (lines: string[]) => lines.filter((line) => line.startsWith('Cache-Control:'));
  expect(cache(rules.get('/*')!)).toEqual([
    'Cache-Control: public, max-age=0, must-revalidate, no-transform',
  ]);
  const others = [...rules].filter(([path]) => path!.startsWith('/') && path !== '/*');
  for (const [path, lines] of others) {
    expect(lines[0], path).toBe('! Cache-Control');
    expect(cache(lines), path).toHaveLength(1);
    expect(cache(lines)[0], path).not.toContain('no-transform');
  }
  const covered = (file: string) =>
    others.some(([path]) =>
      path.endsWith('*') ? file.startsWith(path.slice(0, -1)) : file === path,
    );
  const assets = readdirSync('public', { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !/^[._]/.test(entry.name))
    .map((entry) => `/${relative('public', join(entry.parentPath, entry.name))}`);
  for (const file of [...assets, '/_astro/x.js', '/sw.js', '/robots.txt', '/sitemap.xml']) {
    expect(covered(file), file).toBe(true);
  }
  expect(headers).not.toContain('unsafe-inline');
});
