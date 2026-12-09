// Screenshots of every component example, compared with the reference screenshots in __screenshots__/, so a change
// that alters how a component looks cannot pass unnoticed. Desktop and phone, and on desktop also in forced colours
// (Windows contrast themes), where a component must keep its borders, focus and states.
//
// GGDS uses each device's own fonts, so screenshots differ between operating systems: the references are made on
// Linux, by the "Screenshots" workflow in GitHub Actions, and compared on Linux only (CI). After an intended change
// to how something looks, run that workflow on your branch and commit the screenshots it makes (see CONTRIBUTING.md).
import { expect, test } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const components = readdirSync(new URL('packages/html/components/', root));
const EXAMPLES = components.flatMap((slug) => {
  const dir = new URL(`site/examples/${slug}/`, root);
  return existsSync(dir) ? readdirSync(dir).filter((f) => /^\d+-[a-z0-9-]+\.html$/.test(f)).sort().map((f) => ({ slug, file: f })) : [];
});

const references = (project: string) => existsSync(fileURLToPath(new URL(`tests/browser/__screenshots__/${project}/`, root)));

test.describe('how each component looks', () => {
  test.skip(process.platform !== 'linux' && !process.env['GGDS_SCREENSHOTS'], 'screenshots are compared on Linux only, in CI: fonts differ between systems');
  test.beforeEach(async ({ page }, info) => {
    const updating = ['all', 'changed'].includes(info.config.updateSnapshots);
    test.skip(!updating && !references(info.project.name), 'no reference screenshots yet: run the Screenshots workflow');
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('there are component examples to compare', () => {
    expect(EXAMPLES.length).toBeGreaterThan(40);
  });

  for (const { slug, file } of EXAMPLES) {
    const name = `${slug}-${file.replace(/\.html$/, '')}`;
    test(`looks the same: ${slug}/${file}`, async ({ page }) => {
      await page.goto(`/examples/${slug}/${file}`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
    });

    test(`looks the same in forced colours: ${slug}/${file}`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'forced colours: desktop only (Windows contrast themes)');
      await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
      await page.goto(`/examples/${slug}/${file}`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${name}-forced-colours.png`, { fullPage: true });
    });
  }
});
