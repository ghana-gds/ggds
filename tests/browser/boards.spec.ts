// The approved Motion, Cards, Page end and Questions boards in a real browser (DESIGN-FIDELITY.md sections 8 to 13).
import { expect, test, type Locator } from '@playwright/test';

const DESKTOP = { width: 1280, height: 900 };

/** Resolve a colour custom property to the used rgb() value in this element's scheme. */
const resolvedColour = (locator: Locator, customProperty: string) => locator.evaluate((el, property) => {
  const probe = document.createElement('span');
  probe.style.color = `var(${property})`;
  el.append(probe);
  const colour = getComputedStyle(probe).color;
  probe.remove();
  return colour;
}, customProperty);

// DESIGN-FIDELITY.md 10: card hover reveals the arrow and watermark and strengthens the border; keyboard focus also shows the arrow.
test('icon card hover and keyboard focus reveal the approved decorations', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/patterns/index.html');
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
  // The title turns link-coloured and underlined (section 10: "hover: link-hover with underline").
  const link = card.locator('.ggds-card__link');
  await expect(link).toHaveCSS('text-decoration-line', 'underline');
  expect(await link.evaluate((el) => getComputedStyle(el).color)).toBe(await resolvedColour(card, '--ggds-color-link-hover'));
  await link.evaluate((el) => {
    const before = document.createElement('button');
    before.type = 'button';
    before.id = 'boards-focus-before';
    before.textContent = 'Before card';
    el.before(before);
  });
  await page.mouse.move(0, 0);
  await page.locator('#boards-focus-before').focus();
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await expect(arrow).toHaveCSS('opacity', '1');
  await page.locator('#boards-focus-before').evaluate((el) => el.remove());
});

// DESIGN-FIDELITY.md 10: reduced motion reveals both decorations immediately and never transforms them.
test('icon card reduced-motion hover is immediate and has no transforms', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/patterns/index.html');
  const card = page.locator('.ggds-card--icon').first();
  const arrow = card.locator('.ggds-card__arrow');
  const mark = card.locator('.ggds-card__mark');
  await card.hover();
  expect(await arrow.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  expect(await mark.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  expect(await arrow.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
  expect(await mark.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
});

// DESIGN-FIDELITY.md 10: touch devices always show the arrow in place and do not render the watermark.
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
    await page.goto('/patterns/index.html');
    const card = page.locator('.ggds-card--icon').first();
    await expect(card.locator('.ggds-card__arrow')).toHaveCSS('opacity', '1');
    await expect(card.locator('.ggds-card__arrow')).toHaveCSS('transform', 'none');
    await expect(card.locator('.ggds-card__mark')).toHaveCSS('display', 'none');
  } finally {
    await context.close();
  }
});

// DESIGN-FIDELITY.md 12: at desktop width the introduction and accordion sit side by side, disclosures open, and hover is colour only.
test('What is GGDS uses the desktop accordion layout and interactions', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/index.html');
  const section = page.locator('section[aria-labelledby="what-h"]');
  const intro = section.locator('.home-what__intro');
  const accordion = section.locator('.ggds-accordion');
  const introBox = await intro.boundingBox();
  const accordionBox = await accordion.boundingBox();
  expect(introBox).not.toBeNull();
  expect(accordionBox).not.toBeNull();
  expect(introBox!.x + introBox!.width).toBeLessThan(accordionBox!.x);

  const questions = accordion.locator('details.ggds-disclosure');
  await expect(questions).toHaveCount(4);
  await expect(questions.first()).toHaveAttribute('open', '');
  const secondSummary = questions.nth(1).locator('summary.ggds-disclosure__summary');
  await secondSummary.click();
  await expect(questions.nth(1)).toHaveAttribute('open', '');
  await secondSummary.hover();
  await expect(secondSummary).toHaveCSS('color', await resolvedColour(secondSummary, '--ggds-color-link'));
  await expect(secondSummary).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

// DESIGN-FIDELITY.md 12: below the grid breakpoint the introduction stacks first and the extra lead sentence disappears.
test('What is GGDS stacks at 375px and hides the extra lead', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/index.html');
  const section = page.locator('section[aria-labelledby="what-h"]');
  const introBox = await section.locator('.home-what__intro').boundingBox();
  const accordionBox = await section.locator('.ggds-accordion').boundingBox();
  expect(introBox).not.toBeNull();
  expect(accordionBox).not.toBeNull();
  expect(introBox!.y + introBox!.height).toBeLessThanOrEqual(accordionBox!.y + 1);
  await expect(section.locator('.home-what__more')).toBeHidden();
});

// DESIGN-FIDELITY.md 11: the floating Top button appears after scrolling, changes only its background on hover, and follows dark scheme.
test('the floating Top button appears, has a quiet hover and follows dark scheme', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/components/button.html');
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 2.5));
  const top = page.locator('.docs-totop--float');
  await expect(top).toBeVisible();
  await expect(top).toHaveCSS('opacity', '1');
  const lightBackground = await top.evaluate((el) => getComputedStyle(el).backgroundColor);
  await top.hover();
  await expect.poll(() => top.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(lightBackground);
  await expect(top).toHaveCSS('text-decoration-line', 'none');

  await page.mouse.move(0, 0);
  await page.evaluate(() => document.documentElement.setAttribute('data-ggds-scheme', 'dark'));
  await expect.poll(() => top.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(lightBackground);
});

// DESIGN-FIDELITY.md 9: no hero artwork animates on page load, even when reduced motion is not requested.
test('hero art is still without reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/components/hero.html');
  // No built page carries the drawing in this build (it is on the agencies' example sites), so add one with the
  // classes that used to orbit, float and pulse on load.
  await page.evaluate(() => {
    const art = document.createElement('div');
    art.className = 'ggds-hero__art';
    art.innerHTML = '<svg viewBox="0 0 560 500"><circle class="ggds-hero-art__orbit" cx="280" cy="250" r="200"/><circle class="ggds-hero-art__orbit ggds-hero-art__orbit--reverse" cx="280" cy="250" r="160"/><g class="ggds-hero-art__plane"><rect width="10" height="10"/></g><g class="ggds-hero-art__plane ggds-hero-art__plane--front"><rect width="10" height="10"/></g><g><circle class="ggds-hero-art__pulse" r="8"/><circle class="ggds-hero-art__pulse" r="8"/></g></svg>';
    (document.querySelector('.ggds-hero') ?? document.body).append(art);
  });
  const art = page.locator('.ggds-hero__art *');
  expect(await art.count()).toBeGreaterThan(0);
  const moving = await art.evaluateAll((elements) => elements
    .filter((el) => getComputedStyle(el).animationName !== 'none')
    .map((el) => `${el.tagName}.${el.getAttribute('class') ?? ''}: ${getComputedStyle(el).animationName}`));
  expect(moving).toEqual([]);
});

// DESIGN-FIDELITY.md 9: hovering a showcase tile does not lift or pan its frame.
test('showcase hover leaves the frame still', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  const response = await page.goto('/showcase/index.html');
  test.skip(!response?.ok(), 'the built showcase page is not present');
  const link = page.locator('.docs-showcase__link').first();
  const frame = page.locator('.docs-showcase__frame').first();
  await link.hover();
  await expect(frame).toHaveCSS('transform', 'none');
});
