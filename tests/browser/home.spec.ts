// The documentation's hands-on sections (docs/home.mjs, docs/home.js): the institution picker on the Themes page,
// and the form to try and the page to resize on Make a website.
import { expect, test } from '@playwright/test';

// The institution picker is on the Themes page (decision D19): it colours the documentation's own lines, on every
// documentation page, and never a button, a link or an example.
test('choosing an institution colours the documentation\'s lines on every page, never the buttons', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/themes.html');
  const bg = (s: string) => page.locator(s).first().evaluate((el) => getComputedStyle(el).backgroundColor);
  const button = await bg('.home-theme__preview .ggds-button');
  await page.locator('label[for="home-theme-pcsrc"]').click();
  await expect(page.locator('#home-theme-pcsrc')).toBeChecked();
  const footerLine = () => page.locator('.docs-footer').evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(await footerLine()).toBe('rgb(202, 10, 21)'); // PCSRC's colour, #ca0a15
  expect(await page.locator('.docs-masthead').evaluate((el) => getComputedStyle(el).boxShadow)).toContain('rgb(202, 10, 21)');
  expect(await bg('.home-theme__preview .ggds-button')).toBe(button);
  await expect(page.locator('.home-theme__name[data-theme="pcsrc"]')).toBeVisible();
  // Remembered on the next page (theme-pref.js).
  await page.goto('/components/button.html');
  expect(await footerLine()).toBe('rgb(202, 10, 21)');
});

test('the theme picker works from the keyboard', async ({ page }) => {
  await page.goto('/themes.html');
  await page.locator('#home-theme-mocdti').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#home-theme-csa')).toBeChecked();
});

test('the form to try shows the error summary, then the confirmation', async ({ page }) => {
  await page.goto('/make-a-website.html');
  const input = page.getByLabel('What is your Ghana Card number?');
  await page.locator('#home-try-form').getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#home-try-summary')).toBeFocused();
  await expect(page.locator('#home-try-summary')).toContainText('Enter your Ghana Card number');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#home-try-summary-link').click();
  await expect(input).toBeFocused();
  await input.fill('gha 123456789 0');
  await page.locator('#home-try-form').getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#home-try-reference')).toHaveText('GHA-123456789-0');
  await expect(page.locator('#home-try-panel')).toBeFocused();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(input).toHaveValue('');
  // A non-citizen Ghana Card starts with the holder's own country code, not GHA.
  await input.fill('nga-123456789-0');
  await page.locator('#home-try-form').getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#home-try-reference')).toHaveText('NGA-123456789-0');
});

test('the page frame resizes, and never makes the page scroll sideways', async ({ page }) => {
  await page.goto('/make-a-website.html');
  const device = page.locator('[data-home-screens-device]');
  await page.getByRole('button', { name: /Laptop/ }).click();
  await expect(page.getByRole('button', { name: /Laptop/ })).toHaveAttribute('aria-pressed', 'true');
  // The frame glides to its new width, so wait for it to settle.
  const width = () => device.evaluate((el) => (el as HTMLElement).offsetWidth);
  await expect.poll(width).toBe(1280);
  await page.getByRole('button', { name: /Small phone/ }).click();
  await expect.poll(width).toBe(320);
  await expect(page.locator('#home-width-out')).toContainText('320px');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
