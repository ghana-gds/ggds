// "What you can build" (DESIGN-FIDELITY.md section 14, 21 December 2026): one quiet list of equal-sized,
// still tiles on the homepage, and the concise showcase page. Written from the design, against the built site.
import { expect, test, type Locator } from '@playwright/test';

const DESKTOP = { width: 1280, height: 900 };
const BUILT_SECTION = 'section[aria-labelledby="built-h"]';

const roundedFrameHeights = (list: Locator) => list.locator('.docs-showcase__frame')
  .evaluateAll((frames) => frames.map((frame) => Math.round(frame.getBoundingClientRect().height)));

// DESIGN-FIDELITY section 14: the homepage has one eight-tile list and no group headings, peeks or footnote.
test('the homepage has one quiet list of eight showcase tiles', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/index.html');
  const section = page.locator(BUILT_SECTION);
  const list = section.locator('.docs-showcase');
  await expect(list).toHaveCount(1);
  await expect(list.locator('.docs-showcase__item')).toHaveCount(8);
  await expect(section.locator('h3')).toHaveCount(0);
  await expect(section.locator('.docs-showcase__peek')).toHaveCount(0);
  await expect(section.locator('.docs-shots__note')).toHaveCount(0);
  const paragraphsBefore = await list.evaluate((ul) => {
    const paragraphs = [...ul.closest('section')!.querySelectorAll('p')];
    return paragraphs.filter((p) => p.compareDocumentPosition(ul) & Node.DOCUMENT_POSITION_FOLLOWING).length;
  });
  expect(paragraphsBefore).toBe(1);
});

// DESIGN-FIDELITY section 14: every desktop frame, including the phone, is equal height and every name is one line.
test('desktop showcase frames are equal height and names stay on one line', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/index.html');
  const list = page.locator(BUILT_SECTION).locator('.docs-showcase');
  const frames = list.locator('.docs-showcase__frame');
  await expect(frames).toHaveCount(8);
  await expect(list.locator('.docs-showcase__frame--phone')).not.toHaveCount(0);
  expect(new Set(await roundedFrameHeights(list)).size).toBe(1);

  const names = list.locator('.docs-showcase__name');
  await expect(names).toHaveCount(8);
  const metrics = await names.evaluateAll((elements) => elements.map((name) => ({
    height: name.getBoundingClientRect().height,
    lineHeight: parseFloat(getComputedStyle(name).lineHeight),
  })));
  for (const [index, metric] of metrics.entries()) {
    expect(metric.height, `tile ${index + 1}: one-line name`).toBeLessThan(metric.lineHeight * 1.6);
  }
});

// DESIGN-FIDELITY section 14: the tile name is its product label and the line beneath is the example's own title.
test('showcase names are product labels with example titles beneath', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/index.html');
  const first = page.locator(BUILT_SECTION).locator('.docs-showcase__item').first();
  await expect(first.locator('.docs-showcase__name')).toHaveText('Online service');
  await expect(first.locator('p.docs-showcase__summary')).toHaveText('Apply for a fishing licence');
});

// DESIGN-FIDELITY section 14: hover changes only the frame's border; the picture and frame stay still.
test('showcase hover changes the border without moving the frame or picture', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, 'hover is for wide screens; phones tap straight through');
  await page.setViewportSize(DESKTOP);
  await page.goto('/index.html');
  const tile = page.locator(BUILT_SECTION).locator('.docs-showcase__link').first();
  const frame = tile.locator('.docs-showcase__frame');
  const image = tile.locator('.docs-showcase__img');
  await expect(image).toHaveCSS('object-position', /^50% 0(%|px)$/);
  await expect(frame).toHaveCSS('transform', 'none');
  await tile.hover();
  await expect.poll(() => frame.evaluate((el) => {
    const colour = getComputedStyle(el).borderTopColor;
    return colour !== 'transparent' && colour !== 'rgba(0, 0, 0, 0)';
  })).toBe(true);
  await page.waitForTimeout(600);
  await expect(image).toHaveCSS('object-position', /^50% 0(%|px)$/);
  await expect(frame).toHaveCSS('transform', 'none');
});

// DESIGN-FIDELITY section 14: the phone list scrolls sideways and keeps all tile frames the same height.
test('the 375px showcase list scrolls sideways with equal-height frames', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/index.html');
  const list = page.locator(BUILT_SECTION).locator('.docs-showcase');
  const width = await list.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
  expect(width.scroll).toBeGreaterThan(width.client);
  expect(new Set(await roundedFrameHeights(list)).size).toBe(1);
});

// DESIGN-FIDELITY section 14: the showcase intro has at most two paragraphs and each information panel starts with a p.
test('the showcase page has a concise intro and information panels that start with paragraphs', async ({ page }) => {
  await page.goto('/showcase/index.html');
  const introParagraphs = await page.locator('main .ggds-main').evaluate((main) => {
    let afterH1 = false;
    let count = 0;
    for (const child of main.children) {
      if (child.tagName === 'H1') {
        afterH1 = true;
        continue;
      }
      if (!afterH1) continue;
      if (child.matches('h2, section, ul[class^="docs-"]')) break;
      if (child.tagName === 'P') count++;
    }
    return count;
  });
  expect(introParagraphs).toBeLessThanOrEqual(2);

  const info = page.locator('.docs-scx__info');
  expect(await info.count()).toBeGreaterThan(0);
  const firstTags = await info.evaluateAll((panels) => panels.map((panel) => panel.firstElementChild?.tagName));
  expect(firstTags).toEqual(firstTags.map(() => 'P'));
});
