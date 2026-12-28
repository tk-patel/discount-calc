import { defineConfig, devices } from '@playwright/test';

const port = 4329;
const url = `http://127.0.0.1:${port}`;
const preview = `npm run preview -- --host 127.0.0.1 --port ${port} --ignore-lock`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Pixel 7'] } },
    { name: 'webkit', use: { ...devices['iPhone 13'] } },
  ],
  webServer: {
    // E2E_SKIP_BUILD is set by scripts/verify.mjs, which has already built dist/.
    command: process.env.E2E_SKIP_BUILD ? preview : `npm run build && ${preview}`,
    url,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
