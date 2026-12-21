// The official banner on a phone (DESIGN-FIDELITY.md section 16, 21 December 2026): one thin row at every phone
// width. The full sentence does not fit beside the arms and "How to tell" below 48rem, so the banner shows its
// short label there and keeps the sentence for screen readers. An unofficial copy keeps its full warning.
import { expect, test, type Locator } from '@playwright/test';

const SENTENCE = 'An official website of the Government of Ghana';

const isClipped = (el: Locator) => el.evaluate((node) => {
  const style = getComputedStyle(node);
  return style.position === 'absolute' && node.getBoundingClientRect().width <= 1 && style.clipPath !== 'none';
});

for (const width of [320, 360, 375, 414]) {
  test(`the official banner is one row on a ${width} px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('/index.html');
    const banner = page.locator('.ggds-banner');
    const short = banner.locator('.ggds-banner__short');
    await expect(short).toBeVisible();
    await expect(short).toHaveAttribute('aria-hidden', 'true');
    // One line of text from 360 px (at 320 the label may take two lines, inside the same 36 px row), and
    // "How to tell" always on the same row.
    if (width >= 360) {
      const lineHeight = await short.evaluate((node) => parseFloat(getComputedStyle(node).lineHeight));
      expect((await short.boundingBox())!.height).toBeLessThanOrEqual(lineHeight + 1);
    }
    expect((await banner.boundingBox())!.height).toBeLessThanOrEqual(40);
    const [summary, toggle] = await Promise.all([banner.locator('.ggds-banner__summary').boundingBox(), banner.locator('.ggds-banner__toggle').boundingBox()]);
    expect(toggle!.y + toggle!.height / 2).toBeGreaterThan(summary!.y);
    expect(toggle!.y + toggle!.height / 2).toBeLessThan(summary!.y + summary!.height);
    // The full sentence is still there for screen readers: visually hidden, never removed.
    const sentence = banner.locator('.ggds-banner__text');
    await expect(sentence).toHaveText(SENTENCE);
    expect(await isClipped(sentence)).toBe(true);
    await expect(sentence).not.toHaveAttribute('aria-hidden', /.*/);
  });
}

test('the official banner shows the full sentence from 48rem', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 700 });
  await page.goto('/index.html');
  const sentence = page.locator('.ggds-banner__text');
  await expect(sentence).toHaveText(SENTENCE);
  expect(await isClipped(sentence)).toBe(false);
  await expect(page.locator('.ggds-banner__short')).toBeHidden();
});

test('an unofficial copy keeps its full warning on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/examples/banner/2-unofficial.html');
  await expect(page.locator('.ggds-banner__short')).toHaveCount(0);
  const warning = page.locator('.ggds-banner__text');
  await expect(warning).toContainText('not the official');
  expect(await isClipped(warning)).toBe(false);
});
