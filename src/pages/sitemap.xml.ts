import type { APIRoute } from 'astro';
import { absoluteUrl, PUBLIC_PATHS } from '../site';

// Empty until a site URL is configured: a sitemap may only hold full addresses.
export const GET: APIRoute = () => {
  const urls = PUBLIC_PATHS.map(absoluteUrl)
    .filter((url) => url !== null)
    .map((url) => `<url><loc>${url.replaceAll('&', '&amp;')}</loc></url>`);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
