import { defineConfig, devices } from '@playwright/test';

// Browser tests run against the built site (pnpm run build), served under the strict CSP (scripts/serve.mjs).
const PORT = 4173;

// axe checks the page's structure, which every browser builds the same way, so the axe scan of every page runs in
// Chromium only; Firefox and WebKit run every behaviour test (keyboard, forms, menus, dialogs, motion, layout).
// Screenshots are compared in Chromium only, on Linux (see visual.spec.ts).
// So are the page builder stylesheets' comparisons, which measure every example.
const CHROMIUM_ONLY = ['**/accessibility.spec.ts', '**/visual.spec.ts', '**/embed.spec.ts'];

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  // One folder per project, with no platform in the name: the reference screenshots are made on Linux only.
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{arg}{ext}',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: 'disabled', caret: 'hide' } },
  webServer: {
    command: 'node scripts/serve.mjs',
    url: `http://localhost:${PORT}/index.html`,
    reuseExistingServer: !process.env['CI'],
    env: { PORT: String(PORT) },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testIgnore: CHROMIUM_ONLY },
    // Safari on an iPhone: WebKit, with a phone's screen, touch and user agent.
    { name: 'iphone', use: { ...devices['iPhone 13'] }, testIgnore: CHROMIUM_ONLY },
  ],
});
