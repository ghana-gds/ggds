// axe (WCAG 2.2 A and AA rules) on every page of the built site, with no Content Security Policy violation.
// Automated checks find only part of the problems: manual assistive-technology testing is still required (D-09).
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { PAGES } from './pages.ts';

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
