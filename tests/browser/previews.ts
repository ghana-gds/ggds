// The components index puts a small live preview on each card, and each pattern page a strip of small screens, when
// they come near the screen (docs/previews.js). Checks that look at a page "with previews loaded" scroll through it
// first, a step at a time, so every box has been near the screen, and wait until every preview is in.
import { expect, type Page } from '@playwright/test';

export async function loadAllPreviews(page: Page) {
  // Only the boxes that are drawn: phones get a compact list with none on the components index. A pattern page's
  // strip fills all its screens at once.
  const boxes = page.locator(':is(.docs-card__shot, .docs-journey__screen):visible');
  const n = await boxes.count();
  if (!n) return 0;
  for (let y = 0; y <= await page.evaluate(() => document.documentElement.scrollHeight); y += 500) {
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(30);
  }
  await expect(page.locator(':is(.docs-card__shot, .docs-journey__screen).docs-has-preview:visible')).toHaveCount(n);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  return n;
}
