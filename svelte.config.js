import { vitePreprocess } from '@astrojs/svelte';

export default {
  preprocess: vitePreprocess(),
  // Only Svelte's own developer tools read the version it would otherwise announce.
  compilerOptions: { discloseVersion: false },
};
