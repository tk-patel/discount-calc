import type { APIRoute } from 'astro';
import { PAGE_NAMES, pageLangs, pagePath } from '../content/pages';
import { LANGUAGES } from '../i18n/languages';
import { absoluteUrl } from '../site';

/** Every page search engines may list. /dev/ and the 404 pages stay out. */
const paths = [
  ...LANGUAGES.map((entry) => entry.path),
  ...PAGE_NAMES.filter((page) => page !== '404').flatMap((page) =>
    pageLangs(page).map((lang) => pagePath(page, lang)),
  ),
];

// Empty until a site URL is configured: a sitemap may only hold full addresses.
export const GET: APIRoute = () => {
  const urls = paths
    .map(absoluteUrl)
    .filter((url) => url !== null)
    .map((url) => `<url><loc>${url.replaceAll('&', '&amp;')}</loc></url>`);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
