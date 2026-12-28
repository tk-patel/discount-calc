// One manifest per language, from public/manifest.webmanifest, so a Home Screen icon carries the
// language's name and opens in it. Its "?pwa=" is read at the top of "/" (i18n/redirect.ts).
import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { LANGUAGES } from '../../i18n/languages';
import { TABLES } from '../../i18n/tables';
import { localName, SITE_NAME } from '../../site';

export const getStaticPaths = () =>
  LANGUAGES.map((entry) => ({ params: { code: entry.code.toLowerCase() }, props: entry }));

export const GET: APIRoute<{ code: string; dir: string }> = ({ props: { code, dir } }) => {
  // From the project's folder, where every build runs.
  const base = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as object;
  const table = TABLES[code]!;
  const english = code === 'en';
  return new Response(
    JSON.stringify({
      ...base,
      ...(!english && {
        name: localName(table['app.name']!),
        short_name: table['app.shortName'],
        description: table['app.description'],
      }),
      ...(english && { name: SITE_NAME }),
      lang: code,
      dir,
      start_url: `/?pwa=${code}`,
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
};
