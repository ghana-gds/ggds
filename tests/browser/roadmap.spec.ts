import { expect, test } from '@playwright/test';

// The roadmap to 1.0 (docs/roadmap.mjs, docs/roadmap.js): one version at a time, the filter by who does the work, and
// the whole roadmap without JavaScript.
const open = '.docs-stage:visible';

test('opens on the version being worked on, and a version on the path opens it', async ({ page }) => {
  await page.goto('/roadmap.html');
  await expect(page.locator(open)).toHaveCount(1);
  await expect(page.locator('.docs-road__stop[data-state="now"] .docs-road__link')).toHaveAttribute('aria-current', 'true');
  await page.locator('.docs-road__link[href="#v0-9"]').click();
  await expect(page.locator(open)).toHaveCount(1);
  await expect(page.locator('#v0-9')).toBeFocused();
  await expect(page).toHaveURL(/#v0-9$/);
  const work = page.locator(`${open} details`).first();
  await work.locator('summary').click();
  await expect(work).toContainText('Who:');
});

test('a link to a version opens it', async ({ page }) => {
  await page.goto('/roadmap.html#v1-0');
  await expect(page.locator(open)).toHaveCount(1);
  await expect(page.locator('#v1-0')).toBeVisible();
});

test('choosing who shows their work in every version, and says how much', async ({ page }) => {
  await page.goto('/roadmap.html');
  await page.getByRole('button', { name: 'NITA' }).click();
  const shown = page.locator('.docs-work:visible');
  await expect(page.locator('.docs-work[data-who~="nita"]:visible')).toHaveCount(await shown.count());
  await expect(page.locator('.docs-road [role="status"]')).toContainText(`${await shown.count()} pieces of work shown for: NITA`);
  for (const stage of await page.locator(open).all()) await expect(stage.locator('.docs-work:visible')).not.toHaveCount(0);
  await page.getByRole('button', { name: 'Everyone' }).click();
  await expect(page.locator(open)).toHaveCount(5);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every version is on the page, and the filters are not', async ({ page }) => {
    await page.goto('/roadmap.html');
    await expect(page.locator(open)).toHaveCount(5);
    await expect(page.locator('.docs-road__tools')).toBeHidden();
  });
});
