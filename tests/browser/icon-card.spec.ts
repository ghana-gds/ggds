// Icon cards: pointing at one, or reaching it with the keyboard, shows its arrow and watermark, and nothing moves.
import { expect, test, type Locator } from '@playwright/test';

const DESKTOP = { width: 1280, height: 900 };
const CARDS = '/examples/card/3-icons.html';

/** Resolve a colour custom property to the used rgb() value in this element's scheme. */
const resolvedColour = (locator: Locator, customProperty: string) => locator.evaluate((el, property) => {
  const probe = document.createElement('span');
  probe.style.color = `var(${property})`;
  el.append(probe);
  const colour = getComputedStyle(probe).color;
  probe.remove();
  return colour;
}, customProperty);

test('icon card hover and keyboard focus show the arrow and the watermark', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto(CARDS);
  test.skip(await page.evaluate(() => matchMedia('(hover: none)').matches), 'a touch screen shows the arrow at rest: the touch test covers it');
  const card = page.locator('.ggds-card--icon').first();
  const arrow = card.locator('.ggds-card__arrow');
  const mark = card.locator('.ggds-card__mark');
  await expect(arrow).toHaveCSS('opacity', '0');
  await expect(mark).toHaveCSS('opacity', '0');

  await card.hover();
  await page.waitForTimeout(400);
  await expect(arrow).toHaveCSS('opacity', '1');
  await expect(mark).toHaveCSS('opacity', '1');
  await expect(mark).toHaveCSS('transform', 'none');
  const border = await card.evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(border).toBe(await resolvedColour(card, '--ggds-color-border-strong'));
  // The title takes the hover link colour and an underline.
  const link = card.locator('.ggds-card__link');
  await expect(link).toHaveCSS('text-decoration-line', 'underline');
  expect(await link.evaluate((el) => getComputedStyle(el).color)).toBe(await resolvedColour(card, '--ggds-color-link-hover'));
  await link.evaluate((el) => {
    const before = document.createElement('button');
    before.type = 'button';
    before.id = 'focus-before';
    before.textContent = 'Before card';
    el.before(before);
  });
  await page.mouse.move(0, 0);
  await page.locator('#focus-before').focus();
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await expect(arrow).toHaveCSS('opacity', '1');
  await page.locator('#focus-before').evaluate((el) => el.remove());
});

// Reduced motion shows both at once.
test('icon card reduced-motion hover is immediate and has no transforms', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(CARDS);
  const card = page.locator('.ggds-card--icon').first();
  const arrow = card.locator('.ggds-card__arrow');
  const mark = card.locator('.ggds-card__mark');
  await card.hover();
  expect(await arrow.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  expect(await mark.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  expect(await arrow.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
  expect(await mark.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
});

// Touch screens have no hover: the arrow always shows, and there is no watermark.
test('icon cards on touch show the arrow and hide the watermark', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    const page = await context.newPage();
    const hoverNone = await page.evaluate(() => matchMedia('(hover: none)').matches);
    test.skip(!hoverNone, 'this browser does not expose a touch context as (hover: none)');
    await page.goto(CARDS);
    const card = page.locator('.ggds-card--icon').first();
    await expect(card.locator('.ggds-card__arrow')).toHaveCSS('opacity', '1');
    await expect(card.locator('.ggds-card__arrow')).toHaveCSS('transform', 'none');
    await expect(card.locator('.ggds-card__mark')).toHaveCSS('display', 'none');
  } finally {
    await context.close();
  }
});
