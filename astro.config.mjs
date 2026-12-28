// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

export default defineConfig({
  output: 'static',
  // Undecided. Without it there are no canonical, sitemap or share-image addresses.
  site: process.env.PUBLIC_SITE_URL || undefined,
  integrations: [svelte()],
  // HTML is served uncompressed (public/_headers), so styles stay in files that are compressed
  // and cached rather than being written into every page.
  build: { inlineStylesheets: 'never' },
  // Don't preload what the page has already loaded by the time of a dynamic import: WebKit says
  // so in the console. A plugin, because Astro drops `vite.build.modulePreload` for the client.
  vite: {
    plugins: [
      {
        // Vite wraps every dynamic import in a helper that preloads the chunk's own imports and
        // styles. Ours have no styles and import only what the page has, so the helper is 1 KB and
        // one request for nothing. The build fails if a lazy chunk ever gets styles.
        name: 'plain-dynamic-imports',
        enforce: 'pre',
        applyToEnvironment: (environment) => environment.name === 'client',
        resolveId: (id) => (id === '\0vite/preload-helper.js' ? id : null),
        load: (id) =>
          id === '\0vite/preload-helper.js'
            ? 'export const __vitePreload = (load) => load();'
            : null,
        generateBundle(_options, bundle) {
          for (const chunk of Object.values(bundle)) {
            if (chunk.type === 'chunk' && chunk.isDynamicEntry && chunk.viteMetadata?.importedCss.size) {
              this.error(`${chunk.fileName} is loaded on demand and has styles, which need the helper.`);
            }
          }
        },
      },
      {
        name: 'no-repeat-preload',
        configEnvironment(environment) {
          if (environment !== 'client') return;
          return {
            build: {
              rolldownOptions: {
                output: {
                  codeSplitting: {
                    groups: [
                      {
                        name: 'app',
                        // The runtime and the calculator are always fetched together, and gzip
                        // does better on them as one file.
                        test: /node_modules[\\/]svelte[\\/]|src[\\/]components[\\/](Calculator|Receipt|Total|Keypad|Chips|Modes|Adds|TopBar|Field|InstallHint)\.svelte|src[\\/](state|engine[\\/](calculate|money|reverse|typing|rates|locate|index)|i18n[\\/]index|components[\\/](places|press|focus|format|text)\.)/,
                      },
                    ],
                  },
                },
              },
              modulePreload: {
                // Every page's own scripts have these two. The calculator page, which is the only
                // one to ask for the sheets, has the Svelte runtime as well.
                resolveDependencies: (file, deps) =>
                  deps.filter(
                    (dep) =>
                      !/\/(offline|preload-helper)\./.test(dep) &&
                      !(file.includes('Sheets.') && /\/index-client\./.test(dep)),
                  ),
              },
            },
          };
        },
      },
    ],
  },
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
