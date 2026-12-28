// @ts-check
// First-visit weight of dist/index.html against the budgets in PLAN.md section 8 (1 KB = 1024 bytes).
// Everything is counted gzipped, except the HTML itself, which is sent as it is.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import ts from 'typescript';

export const TOTAL_LIMIT = 100 * 1024;
export const JS_LIMIT = 40 * 1024;

const ORIGIN = 'http://dist.invalid';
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

/** @param {string} distDir */
export function measure(distDir) {
  const html = readFileSync(join(distDir, 'index.html'), 'utf8');
  /** @type {Map<string, { type: 'html' | 'css' | 'js' | 'font', bytes: number }>} */
  const files = new Map();
  // HTML goes out uncompressed: no-transform in public/_headers, which keeps the host from
  // writing scripts into it, stops compression too.
  files.set('/index.html', { type: 'html', bytes: Buffer.byteLength(html) });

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

  const page = html.replace(/<!--[\s\S]*?-->/g, '');
  let inlineJs = '';
  const markup = page.replace(
    /<(script|style)\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/\1>/gi,
    (_, tag, attrs, body) => {
      const type = attributes(attrs).type ?? '';
      if (tag.toLowerCase() === 'style') followCss(body, '/index.html');
      else if (/^$|^module$|javascript/.test(type) && body) {
        inlineJs += body;
        followJs(body, '/index.html');
      }
      return `<${tag}${attrs}></${tag}>`;
    },
  );

  for (const [, tag = '', source = ''] of markup.matchAll(TAG)) {
    const attrs = attributes(source);
    const name = tag.toLowerCase();
    if (name === 'script' && attrs.src) add(attrs.src, '/index.html', 'js');
    if (name === 'astro-island') {
      for (const key of ['component-url', 'renderer-url', 'before-hydration-url']) {
        if (attrs[key]) add(attrs[key], '/index.html', 'js');
      }
    }
    if (name === 'link' && attrs.href) {
      const rel = (attrs.rel ?? '').toLowerCase().split(/\s+/);
      if (rel.includes('stylesheet')) add(attrs.href, '/index.html', 'css');
      if (rel.includes('modulepreload')) add(attrs.href, '/index.html', 'js');
      if (rel.includes('preload')) {
        if (attrs.as === 'font') add(attrs.href, '/index.html', 'font');
        if (attrs.as === 'style') add(attrs.href, '/index.html', 'css');
        if (attrs.as === 'script') add(attrs.href, '/index.html', 'js');
      }
    }
  }

  // The page registers the service worker once it is idle. What the worker then keeps for offline
  // use is not counted, the worker itself is.
  if (existsSync(join(distDir, 'sw.js'))) add('/sw.js', '/index.html', 'js');

  const rows = [...files].map(([path, file]) => ({ path, ...file }));
  const total = rows.reduce((sum, row) => sum + row.bytes, 0);
  // Inline scripts are already inside the HTML row, so they add to JS but not to the total.
  const inlineJsBytes = inlineJs ? gzipSync(inlineJs).length : 0;
  const js = rows.reduce((sum, row) => sum + (row.type === 'js' ? row.bytes : 0), inlineJsBytes);
  return { rows, total, js, inlineJsBytes, ok: total <= TOTAL_LIMIT && js <= JS_LIMIT };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = measure(resolve(process.argv[2] ?? 'dist'));
  const kb = (/** @type {number} */ bytes) => `${(bytes / 1024).toFixed(2)} KB`;
  const line = (/** @type {string} */ a, /** @type {string} */ b, /** @type {string} */ c) =>
    console.log(`${a.padEnd(60)} ${b.padEnd(6)} ${c.padStart(10)}`);
  line('First load of index.html (gzip; HTML as sent, uncompressed)', 'type', 'size');
  for (const row of result.rows) line(row.path, row.type, kb(row.bytes));
  if (result.inlineJsBytes) line('inline scripts (already in index.html)', 'js', kb(result.inlineJsBytes));
  console.log('');
  for (const [label, bytes, limit] of /** @type {const} */ ([
    ['Total', result.total, TOTAL_LIMIT],
    ['JavaScript', result.js, JS_LIMIT],
  ])) {
    console.log(`${label.padEnd(12)} ${kb(bytes)} of ${kb(limit)}  ${bytes <= limit ? 'OK' : 'OVER BUDGET'}`);
  }
  if (!result.ok) process.exitCode = 1;
}
