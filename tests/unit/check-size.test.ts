import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { blockBytes, measure, pages } from '../../scripts/check-size.mjs';

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true })));

function dist(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'size-'));
  dirs.push(dir);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

describe('size check', () => {
  it('follows stylesheets, fonts, islands and static imports, but not dynamic imports', () => {
    const result = measure(
      dist({
        'index.html': `<link rel="stylesheet" href="/a.css">
          <link rel="preload" as="font" href="/f/p.woff2">
          <astro-island component-url="/_astro/c.js" renderer-url="/_astro/r.js" props="{&quot;a&quot;:&quot;>&quot;}"></astro-island>
          <script type="module">import "/_astro/inline-dep.js";</script>
          <!-- <script src="/gone.js"></script> -->`,
        'a.css': '@font-face{src:url(/f/css.woff2)}',
        'f/p.woff2': 'p',
        'f/css.woff2': 'c',
        '_astro/c.js': 'import{a}from"./dep.js";import("./lazy.js");',
        '_astro/r.js': 'export*from"./re.js";',
        '_astro/dep.js': 'import"./deep.js";export const a=1;',
        '_astro/deep.js': '',
        '_astro/re.js': '',
        '_astro/inline-dep.js': '',
        '_astro/lazy.js': '',
      }),
    );
    expect(result.rows.map((row) => row.path).sort()).toEqual([
      '/_astro/c.js',
      '/_astro/deep.js',
      '/_astro/dep.js',
      '/_astro/inline-dep.js',
      '/_astro/r.js',
      '/_astro/re.js',
      '/a.css',
      '/f/css.woff2',
      '/f/p.woff2',
      '/index.html',
    ]);
    expect(result.inlineJsBytes).toBeGreaterThan(0);
    expect(result.ok).toBe(true);
  });

  it('counts the HTML as it is sent, uncompressed, and everything else gzipped', () => {
    const page = `<link rel="stylesheet" href="/a.css"><p>${'é'.repeat(5_000)}</p>`;
    const result = measure(dist({ 'index.html': page, 'a.css': 'p{}'.repeat(5_000) }));
    expect(result.rows[0]!.bytes).toBe(Buffer.byteLength(page));
    expect(result.rows[1]!.bytes).toBeLessThan(200);
  });

  it('fails when JavaScript is over 40 KB', () => {
    const result = measure(
      dist({
        'index.html': '<script type="module" src="/a.js"></script>',
        'a.js': `//${randomBytes(60_000).toString('base64')}`,
      }),
    );
    expect(result.js).toBeGreaterThan(40 * 1024);
    expect(result.total).toBeLessThan(100 * 1024);
    expect(result.ok).toBe(false);
  });

  it('fails when the total is over 100 KB', () => {
    const result = measure(
      dist({
        'index.html': '<link rel="stylesheet" href="/a.css">',
        'a.css': `/*${randomBytes(120_000).toString('base64')}*/`,
      }),
    );
    expect(result.ok).toBe(false);
  });

  it('throws on a missing or third-party file', () => {
    expect(() => measure(dist({ 'index.html': '<script src="/no.js"></script>' }))).toThrow('Missing');
    expect(() =>
      measure(dist({ 'index.html': '<script src="https://example.com/x.js"></script>' })),
    ).toThrow('Third-party');
  });
});

describe('per language', () => {
  it('measures every language’s own first load', () => {
    expect(pages().map((entry: { page: string }) => entry.page)).toEqual(
      ['', 'es/', 'pt-br/', 'fr/', 'de/', 'hi/', 'ja/', 'zh-hans/', 'ar/'].map((dir) => `/${dir}index.html`),
    );
    const files = dist({ 'fr/index.html': '<script src="a.js"></script>', 'fr/a.js': '1' });
    const result = measure(files, '/fr/index.html');
    expect(result.rows.map((row: { path: string }) => row.path)).toContain('/fr/a.js');
  });

  it('weighs a data block', () => {
    const html = '<script type="application/json" id="strings">{"a":"é"}</script>';
    expect(blockBytes(html, 'strings')).toBe(10);
    expect(blockBytes(html, 'places')).toBe(0);
  });
});
