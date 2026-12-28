import type { APIRoute } from 'astro';
import { absoluteUrl } from '../site';

// The sitemap line needs a full address, so it appears only once a site URL is configured.
export const GET: APIRoute = () => {
  const sitemap = absoluteUrl('/sitemap.xml');
  const lines = ['User-agent: *', 'Allow: /', ...(sitemap ? [`Sitemap: ${sitemap}`] : [])];
  return new Response(`${lines.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain' } });
};
