// @ts-check
// Writes sw.js into the built site: src/sw/sw.js with the list of files to keep for offline use
// and a version made from their contents. Run after `astro build`; takes the output folder.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { minify } from 'vite';

const dist = resolve(process.argv[2] ?? 'dist');
const template = readFileSync(new URL('../src/sw/sw.js', import.meta.url), 'utf8');
const languages = JSON.parse(readFileSync(new URL('../src/i18n/languages.json', import.meta.url), 'utf8'))
  .map((/** @type {{ code: string }} */ { code }) => code.toLowerCase())
  .filter((/** @type {string} */ code) => code !== 'en');

// A translated "not found" page is where the host looks for it: 404.html in its folder.
for (const code of languages) {
  const from = join(dist, code, '404', 'index.html');
  if (!existsSync(from)) continue;
  renameSync(from, join(dist, code, '404.html'));
  rmSync(join(dist, code, '404'), { recursive: true });
}

// Not needed offline: test pages, the share image, and files only hosts and crawlers read.
const skip = /^(dev\/.*|og\.png|_headers|_redirects|sw\.js|robots\.txt|sitemap\.xml)$|(^|\/)\.|\.txt$/;

const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((file) => !skip.test(file))
  .sort();

if (!files.includes('index.html') || !files.includes('404.html')) {
  throw new Error(`build-sw: ${dist} is not a built site`);
}

const hash = createHash('sha256').update(template);
/** @type {string[]} */
const urls = [];
/** @type {Record<string, string[]>} */
const langs = {};
for (const file of files) {
  const url = encodeURI(`/${file}`).replace(/\/index\.html$/, '/');
  hash.update(`\0${url}\0`).update(readFileSync(join(dist, file)));
  const code = languages.find(
    (/** @type {string} */ name) => file.startsWith(`${name}/`) || file === `manifests/${name}.webmanifest`,
  );
  if (!code) urls.push(url);
  // The calculator first: the worker reads it to see that the set is of its own version.
  else if (url === `/${code}/`) (langs[code] ??= []).unshift(url);
  else (langs[code] ??= []).push(url);
}
const version = hash.digest('hex').slice(0, 12);

// The languages mostly have the same files, so each list is written once, "*" standing for the
// folder's name: this script counts as first-load JavaScript.
/** @type {Map<string, string[]>} */
const sets = new Map();
for (const [name, files] of Object.entries(langs)) {
  // The calculator stays first; the rest in one order, so that alike sets read alike.
  const [root, ...rest] = files.map((url) => url.replace(`/${name}`, '/*'));
  const list = JSON.stringify([root, ...rest.sort()]);
  sets.set(list, [...(sets.get(list) ?? []), name]);
}
const grouped = [...sets].map(([list, names]) => [names.join(' '), JSON.parse(list)]);

const source = template
  .replace('__VERSION__', version)
  .replace('= __PRECACHE__;', `= ${JSON.stringify(urls)};`)
  .replace('= __LANGS__;', `= ${JSON.stringify(grouped)};`);
// Every first visit downloads it, so its comments and spacing are not sent.
const { code, errors } = await minify('sw.js', source);
if (errors.length) throw new Error(`build-sw: ${errors[0]?.message}`);
writeFileSync(join(dist, 'sw.js'), code);
console.log(
  `sw.js: version ${version}, ${urls.length} files precached, ${Object.keys(langs).length} languages kept when used`,
);
