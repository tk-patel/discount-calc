// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

export default defineConfig({
  output: 'static',
  // Undecided. Without it there are no canonical, sitemap or share-image addresses.
  site: process.env.PUBLIC_SITE_URL || undefined,
  integrations: [svelte()],
  security: {
    // A <meta> policy on every built page, with hashes for Astro's own scripts and styles.
    // Not applied by `astro dev`. Headers that a <meta> tag cannot set are in public/_headers.
    csp: {
      directives: [
        "default-src 'none'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "manifest-src 'self'",
        "worker-src 'self'",
        "base-uri 'none'",
        "form-action 'none'",
        "object-src 'none'",
      ],
      // style="--n:6" attributes in server-rendered HTML. Scripts stay strict.
      styleDirective: { resources: [{ resource: "'unsafe-inline'", kind: 'attribute' }] },
    },
  },
});
