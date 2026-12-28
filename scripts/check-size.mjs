// @ts-check
// First-visit weight of every language's calculator page against the budgets in PLAN.md section 8 (1 KB = 1024 bytes).
// Everything is counted gzipped, except the HTML itself, which is sent as it is.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import ts from 'typescript';

export const TOTAL_LIMIT = 100 * 1024;
export const JS_LIMIT = 40 * 1024;

const ORIGIN = 'http://dist.invalid';
const LANGUAGES = new URL('../src/i18n/languages.json', import.meta.url);
const TAG = /<(link|script|style|astro-island)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTR = /([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

/** @param {string} source */
function attributes(source) {
  /** @type {Record<string, string>} */
  const found = {};
  for (const [, name = '', a, b, c] of source.matchAll(ATTR)) {
    found[name.toLowerCase()] = (a ?? b ?? c ?? '').replaceAll('&amp;', '&');
  }
  return found;
}

/** Static import and re-export specifiers. Dynamic import() is not part of the first load.
 * @param {string} code */
function staticImports(code) {
  const file = ts.createSourceFile('chunk.js', code, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
  return file.statements.flatMap((node) =>
    (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
    node.moduleSpecifier &&
    ts.isStringLiteral(node.moduleSpecifier)
      ? [node.moduleSpecifier.text]
      : [],
  );
}

/** The first load of every language: "/" and each /xx/ page, against the same budgets. */
export function pages() {
  const languages = JSON.parse(readFileSync(LANGUAGES, 'utf8'));
  return languages.map((/** @type {{ code: string }} */ { code }) => ({
    code,
    page: code === 'en' ? '/index.html' : `/${code.toLowerCase()}/index.html`,
  }));
}

/** What a block of data in the page weighs: it is in the HTML, so it is already in the total.
 * @param {string} html @param {string} id */
export function blockBytes(html, id) {
  const block = new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)</script>`);
  return Buffer.byteLength(block.exec(html)?.[1] ?? '');
}

/** @param {string} distDir @param {string} [page] */
export function measure(distDir, page = '/index.html') {
  const html = readFileSync(join(distDir, page), 'utf8');
  /** @type {Map<string, { type: 'html' | 'css' | 'js' | 'font', bytes: number }>} */
  const files = new Map();
  // HTML goes out uncompressed: no-transform in public/_headers, which keeps the host from
  // writing scripts into it, stops compression too.
  files.set(page, { type: 'html', bytes: Buffer.byteLength(html) });

  /**
   * @param {string} ref
   * @param {string} from
   * @param {'css' | 'js' | 'font'} type
   */
  function add(ref, from, type) {
    if (ref.startsWith('data:')) return;
    const url = new URL(ref, new URL(from, ORIGIN));
    if (url.origin !== ORIGIN) throw new Error(`Third-party resource in first load: ${ref}`);
    const path = decodeURIComponent(url.pathname);
    if (files.has(path)) return;
    const file = join(distDir, path);
    if (!existsSync(file)) throw new Error(`Missing from dist: ${path} (referenced by ${from})`);
    const content = readFileSync(file);
    files.set(path, { type, bytes: gzipSync(content).length });
    if (type === 'js') followJs(content.toString(), path);
    if (type === 'css') followCss(content.toString(), path);
  }

  /** @param {string} code @param {string} from */
  function followJs(code, from) {
    for (const spec of staticImports(code)) {
      if (!/^(\.{0,2}\/|https?:)/.test(spec)) throw new Error(`Bare import "${spec}" in ${from}`);
      add(spec, from, 'js');
    }
  }

  /** @param {string} css @param {string} from */
  function followCss(css, from) {
    const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, ref = ''] of code.matchAll(/@import\s*(?:url\()?\s*["']?([^"')\s;]+)/g)) {
      add(ref, from, 'css');
    }
    // Fonts the CSS asks for count too: preloaded or not, the first visit downloads them.
    for (const [, ref = ''] of code.matchAll(/url\(\s*["']?([^"')]+\.(?:woff2?|ttf|otf))["']?\s*\)/g)) {
      add(ref, from, 'font');
    }
  }

  const bare = html.replace(/<!--[\s\S]*?-->/g, '');
  let inlineJs = '';
  const markup = bare.replace(
    /<(script|style)\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/\1>/gi,
    (_, tag, attrs, body) => {
      const type = attributes(attrs).type ?? '';
      if (tag.toLowerCase() === 'style') followCss(body, page);
      else if (/^$|^module$|javascript/.test(type) && body) {
        inlineJs += body;
        followJs(body, page);
      }
      return `<${tag}${attrs}></${tag}>`;
    },
  );

  for (const [, tag = '', source = ''] of markup.matchAll(TAG)) {
    const attrs = attributes(source);
    const name = tag.toLowerCase();
    if (name === 'script' && attrs.src) add(attrs.src, page, 'js');
    if (name === 'astro-island') {
      for (const key of ['component-url', 'renderer-url', 'before-hydration-url']) {
        if (attrs[key]) add(attrs[key], page, 'js');
      }
    }
    if (name === 'link' && attrs.href) {
      const rel = (attrs.rel ?? '').toLowerCase().split(/\s+/);
      if (rel.includes('stylesheet')) add(attrs.href, page, 'css');
      if (rel.includes('modulepreload')) add(attrs.href, page, 'js');
      if (rel.includes('preload')) {
        if (attrs.as === 'font') add(attrs.href, page, 'font');
        if (attrs.as === 'style') add(attrs.href, page, 'css');
        if (attrs.as === 'script') add(attrs.href, page, 'js');
      }
    }
  }

  // The page registers the service worker once it is idle. What the worker then keeps for offline
  // use is not counted, the worker itself is.
  if (existsSync(join(distDir, 'sw.js'))) add('/sw.js', page, 'js');

  const rows = [...files].map(([path, file]) => ({ path, ...file }));
  const total = rows.reduce((sum, row) => sum + row.bytes, 0);
  // Inline scripts are already inside the HTML row, so they add to JS but not to the total.
  const inlineJsBytes = inlineJs ? gzipSync(inlineJs).length : 0;
  const js = rows.reduce((sum, row) => sum + (row.type === 'js' ? row.bytes : 0), inlineJsBytes);
  return { rows, total, js, inlineJsBytes, ok: total <= TOTAL_LIMIT && js <= JS_LIMIT };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dist = resolve(process.argv[2] ?? 'dist');
  const kb = (/** @type {number} */ bytes) => `${(bytes / 1024).toFixed(2)} KB`;
  const line = (/** @type {string} */ a, /** @type {string} */ b, /** @type {string} */ c) =>
    console.log(`${a.padEnd(60)} ${b.padEnd(6)} ${c.padStart(10)}`);
  const all = pages().map((/** @type {{ code: string, page: string }} */ entry) => ({
    ...entry,
    ...measure(dist, entry.page),
  }));
  for (const result of all) {
    line(`First load of ${result.page} (gzip; HTML as sent, uncompressed)`, 'type', 'size');
    for (const row of result.rows) line(row.path, row.type, kb(row.bytes));
    if (result.inlineJsBytes) line('inline scripts (already in the HTML)', 'js', kb(result.inlineJsBytes));
    console.log('');
  }
  console.log('Per language. The data blocks are inside the HTML, so they are inside the total.');
  const cells = (/** @type {string[]} */ row) =>
    row.map((cell, i) => (i ? cell.padStart(11) : cell.padEnd(10))).join(' ');
  console.log(cells(['language', 'JavaScript', 'total', 'strings', 'places']));
  for (const { code, page, js, total, ok } of all) {
    const html = readFileSync(join(dist, page), 'utf8');
    const row = [code, kb(js), kb(total), kb(blockBytes(html, 'strings')), kb(blockBytes(html, 'places'))];
    console.log(`${cells(row)}  ${ok ? 'OK' : 'OVER BUDGET'}`);
  }
  console.log(cells(['limits', kb(JS_LIMIT), kb(TOTAL_LIMIT)]));
  if (!all.every((/** @type {{ ok: boolean }} */ result) => result.ok)) process.exitCode = 1;
}
