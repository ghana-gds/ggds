// The index pages put a small live preview on each card when it comes near the screen (docs/catalogue.js). Checks that
// look at a page "with previews loaded" scroll through it first, a step at a time, so every card has been near the
// screen, and wait until every preview is in.
import { expect, type Page } from '@playwright/test';

export async function loadAllPreviews(page: Page) {
  // Only the boxes that are drawn: phones get a compact list with none.
  const boxes = page.locator('.docs-card__shot:visible');
  const n = await boxes.count();
  if (!n) return 0;
  for (let y = 0; y <= await page.evaluate(() => document.documentElement.scrollHeight); y += 500) {
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(30);
  }
  await expect(page.locator('.docs-card__shot.docs-has-preview:visible')).toHaveCount(n);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  return n;
}
