// The documentation homepage's interactive sections (docs/home.mjs, docs/home.js).
import { expect, test } from '@playwright/test';

test('choosing an institution themes only the preview header, never the site header, hero or footer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html');
  const bg = (s: string) => page.locator(s).first().evaluate((el) => getComputedStyle(el).backgroundColor);
  const before = { header: await bg('body > .ggds-header'), hero: await bg('.ggds-hero'), footer: await bg('.ggds-footer') };
  const select = page.getByLabel('Institution', { exact: true });
  const chosen = await select.locator('option').nth(1).getAttribute('value');
  await select.selectOption({ index: 1 });
  await expect(page.locator('main [data-ggds-theme]').first()).toHaveAttribute('data-ggds-theme', chosen!);
  await expect(page.locator('main .ggds-header--institution').first()).toBeVisible();
  expect(await bg('body > .ggds-header')).toBe(before.header);
  expect(await bg('.ggds-hero')).toBe(before.hero);
  expect(await bg('.ggds-footer')).toBe(before.footer);
  // The choice is not remembered for the whole site.
  await page.goto('/get-started.html');
  expect(await bg('body > .ggds-header')).toBe(before.header);
});

test('the institution chooser is a native select that themes the preview', async ({ page }) => {
  await page.goto('/index.html');
  const select = page.getByLabel('Institution', { exact: true });
  // A native <select>: the browser gives it its keyboard (arrow keys change it on Windows and Linux, open it on macOS),
  // so the test checks it takes focus and that a change, however it is made, themes the preview.
  expect(await select.evaluate((el) => el.tagName)).toBe('SELECT');
  const first = await select.locator('option').first().getAttribute('value');
  const second = await select.locator('option').nth(1).getAttribute('value');
  const secondName = (await select.locator('option').nth(1).textContent())!.trim();
  await select.focus();
  await expect(select).toBeFocused();
  await expect(select).toHaveValue(first!);
  await select.selectOption(second!);
  const preview = page.locator('[data-home-theme-preview]');
  await expect(preview).toHaveAttribute('data-ggds-theme', second!);
  await expect(preview.locator('[data-home-theme-name]')).toHaveText(secondName);
});

test('the form to try shows the error summary, then the confirmation', async ({ page }) => {
  await page.goto('/index.html');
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
});

test('the page frame resizes, and never makes the homepage scroll sideways', async ({ page }) => {
  await page.goto('/index.html');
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
