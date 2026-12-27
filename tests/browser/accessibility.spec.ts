// axe (WCAG 2.2 A and AA rules) on every page of the built site, with no Content Security Policy violation.
// Automated checks find only part of the problems: manual assistive-technology testing is still required (D-09).
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { PAGES } from './pages.ts';

for (const path of PAGES) {
  test(`axe: ${path}`, async ({ page }) => {
    const csp: string[] = [];
    page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text()); });
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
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
