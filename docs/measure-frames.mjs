// Measures how tall each live example is in its frame on the component and pattern pages, on a phone (390 px wide
// screen) and on a computer (1440 px), and writes docs/example-heights.json. docs/build.mjs gives each frame that
// height from the start, so nothing moves when the example loads (CLS 0), and the example is never cut off.
// It measures in Chromium, Firefox and WebKit and keeps the tallest, because browsers draw some controls (a textarea,
// for one) at different heights. docs/docs.js still grows a frame whose example is taller at another width.
// An example that opens something over the page (overlay: true in its first line) is left out and keeps its own height.
//
// Run it after an example changes: pnpm run build, then node scripts/serve.mjs (or PORT=… node scripts/serve.mjs),
// then node docs/measure-frames.mjs [base URL]. tests/browser/component-page.spec.ts fails if a frame is too short.
import { readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from '@playwright/test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] ?? 'http://localhost:4173';
const pages = ['components', 'patterns'].flatMap((d) => readdirSync(join(root, 'site', d)).filter((f) => f.endsWith('.html') && f !== 'index.html').map((f) => `${d}/${f}`));
const out = {};
for (const engine of [chromium, firefox, webkit]) {
const browser = await engine.launch();
for (const [key, width, height] of [['phone', 390, 844], ['desktop', 1440, 900]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  for (const path of pages) {
    await page.goto(`${base}/${path}`);
    const sizes = await page.evaluate(async () => {
      const frames = [...document.querySelectorAll('iframe.docs-frame:not([data-overlay])')];
      await Promise.all(frames.map((f) => new Promise((done) => {
        const ready = () => f.contentDocument?.readyState === 'complete' && f.contentDocument.URL !== 'about:blank';
        if (ready()) return done();
        f.addEventListener('load', done, { once: true });
        f.loading = 'eager';
      })));
      // An example's own scripts start just after it loads (they add ggds-js-enabled), and can change its height.
      for (const f of frames) while (!f.contentDocument.documentElement.classList.contains('ggds-js-enabled')) await new Promise((done) => setTimeout(done, 20));
      // Each example at its natural height: the frame 1 px tall, so nothing stretches to fill it.
      return frames.map((f) => {
        f.style.height = '1px';
        const border = f.offsetHeight - f.clientHeight;
        const h = f.contentDocument.documentElement.scrollHeight + border;
        f.style.height = '';
        return [new URL(f.src).pathname.replace(/^.*?\/examples\//, 'examples/'), h];
      });
    });
    for (const [src, h] of sizes) (out[src] ??= {})[key] = Math.max(out[src][key] ?? 0, h);
  }
  await page.close();
}
await browser.close();
}
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(join(root, 'docs', 'example-heights.json'), `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`docs/example-heights.json: ${Object.keys(sorted).length} examples`);
