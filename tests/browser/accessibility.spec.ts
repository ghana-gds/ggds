// axe (WCAG 2.2 A and AA rules) on every page of the built site, with no Content Security Policy violation.
// Automated checks find only part of the problems: manual assistive-technology testing is still required (D-09).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PAGES } from './pages.ts';
import { loadAllPreviews } from './previews.ts';

// Whole pages also get axe's best practice: every part of the page in a landmark (region), headings in order
// (heading-order), one h1 and one main. Not the examples under /examples/: each is a part of a page, shown in a
// frame, so it has no h1 or main of its own. Not landmark-unique anywhere: axe compares landmarks across frames, and
// each example's frame is its own page, with the landmarks a website copies.
const WHOLE_PAGE = (path: string) => !path.startsWith('/examples/');

for (const path of PAGES) {
  test(`axe: ${path}`, async ({ page }) => {
    const csp: string[] = [];
    page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text()); });
    await page.goto(path);
    // Contrast is measured on the page people read, not halfway through an animation as it opens: wait for the
    // animations that end (not the scroll-driven ones, which follow the scroll and never finish).
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter((a) => a.timeline instanceof DocumentTimeline && Number.isFinite(a.effect?.getComputedTiming().endTime))
      .map((a) => a.finished.catch(() => undefined))));
    const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', ...(WHOLE_PAGE(path) ? ['best-practice'] : [])];
    const { violations } = await new AxeBuilder({ page }).withTags(tags).disableRules(['landmark-unique']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    expect(csp).toEqual([]);
  });
}

// Dark mode: the same rules on every component example and every page of the agency starter, with
// data-ggds-mode="auto" and a device that asks for dark (so the media query path is tested too). Chromium only: the
// colours do not depend on the browser, and light mode is already covered in every browser above.
const DARK = PAGES.filter((p) => /^\/(examples|starter)\//.test(p));
for (const path of DARK) {
  test(`axe, dark mode: ${path}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'colours do not depend on the browser');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(path);
    // Set once the page has its <html> element: a script added before the page loads runs before it exists.
    await page.evaluate(() => document.documentElement.setAttribute('data-ggds-mode', 'auto'));
    expect(await page.evaluate(() => getComputedStyle(document.body).colorScheme)).toBe('dark');
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}

// axe again after people use the page: the live previews and strips filled in, the builder's errors shown, the
// search preview open, the phone menu open. What scripts add is checked, not only what the page starts with.
const axeNow = async (page: Page) => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze())
  .violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
const AFTER: [string, string, (page: Page) => Promise<unknown>][] = [
  ['the components index, every preview in', '/components/index.html', loadAllPreviews],
  ['a pattern page, its strip filled', '/patterns/take-a-payment.html', loadAllPreviews],
  ['a component page, "Where it\'s used" filled', '/components/button.html', loadAllPreviews],
  ['the builder, with its errors shown', '/builder.html', async (page) => {
    await page.locator('[data-step="0"]').getByRole('button', { name: 'Continue' }).click();
    await expect(page.locator('#wb-errors')).toBeFocused();
  }],
  ['the masthead search, its preview open', '/foundations.html', async (page) => {
    await page.locator('#docs-q').fill('error summary');
    await expect(page.locator('#docs-preview .docs-results a').first()).toBeVisible();
  }],
  ['the phone menu, open', '/components/button.html', async (page) => {
    if (await page.locator('.docs-menu__button').isVisible()) await page.locator('.docs-menu__button').click();
  }],
];
for (const [what, path, act] of AFTER) {
  test(`axe after interaction: ${what}`, async ({ page }) => {
    await page.goto(path);
    await act(page);
    expect(await axeNow(page)).toEqual([]);
  });
}

// Reflow (1.4.10): at 320 by 256 CSS pixels (1280 px at 400% zoom), no documentation page scrolls sideways.
// Examples and showcase pages are GGDS's own and are checked by their components' tests.
const site = fileURLToPath(new URL('../../site/', import.meta.url));
const DOCS_PAGES = PAGES.filter((p) => readFileSync(`${site}${p.slice(1)}`, 'utf8').includes('assets/docs.js"'));
test.describe('reflow at 320 px', () => {
  test.use({ viewport: { width: 320, height: 256 } });
  test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop', 'one width, measured once'); });
  for (const path of DOCS_PAGES) {
    test(`no sideways scroll: ${path}`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'load' });
      const { scroll, client } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
      expect(scroll, `${path}: ${scroll} > ${client}`).toBeLessThanOrEqual(client);
    });
  }
});
