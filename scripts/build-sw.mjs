// @ts-check
// Writes sw.js into the built site: src/sw/sw.js with the list of files to keep for offline use
// and a version made from their contents. Run after `astro build`; takes the output folder.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { minify } from 'vite';

const dist = resolve(process.argv[2] ?? 'dist');
const template = readFileSync(new URL('../src/sw/sw.js', import.meta.url), 'utf8');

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
const urls = files.map((file) => {
  const url = encodeURI(`/${file}`).replace(/\/index\.html$/, '/');
  hash.update(`\0${url}\0`).update(readFileSync(join(dist, file)));
  return url;
});
const version = hash.digest('hex').slice(0, 12);

const source = template
  .replace('__VERSION__', version)
  .replace('= __PRECACHE__;', `= ${JSON.stringify(urls)};`);
// Every first visit downloads it, so its comments and spacing are not sent.
const { code, errors } = await minify('sw.js', source);
if (errors.length) throw new Error(`build-sw: ${errors[0]?.message}`);
writeFileSync(join(dist, 'sw.js'), code);
console.log(`sw.js: version ${version}, ${urls.length} files precached`);
