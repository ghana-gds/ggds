// The homepage's map of the 16 regions (docs/regions.mjs, docs/regions.js), as docs/map/region-review.json builds it
// (or REGION_DETAILS=1). With the details on (since 26 December 2026), choosing a region on the map opens a card of its
// facts, and on a phone a tap opens its row in the list; with them off, the map and the list show each region's name
// and capital, and every region links to its row. Each test checks whichever the build has.
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const DETAILS = process.env.REGION_DETAILS === '1'
  || JSON.parse(readFileSync(new URL('../../docs/map/region-review.json', import.meta.url), 'utf8')).details === true;

test.describe('the regions map, from 64rem', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('hovering a region names it and its capital; Escape hides the name', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
    const tip = page.locator('#docs-map-tip');
    await page.locator('#map-region-volta').hover();
    await expect(tip).toBeVisible();
    await expect(tip).toHaveText('Volta, capital Ho');
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
  });

  test('hover previews a region in pale gold; focus and the chosen region stay navy', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
    const style = (sel: string, prop: 'fill' | 'stroke') => page.locator(sel).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
    const expectFill = (sel: string, rgb: string) => expect.poll(() => style(sel, 'fill')).toBe(rgb);
    const label = (id: string) => `.docs-map__labels--full .docs-map__label[data-region="${id}"]`;
    await page.locator('#map-region-volta').hover();
    await expectFill('#map-region-volta use', 'rgb(255, 246, 224)');
    expect(await style('#map-region-volta use', 'stroke')).toBe('rgb(0, 51, 77)');
    await expectFill(label('region-volta'), 'rgb(20, 33, 61)');
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    await page.locator('#map-region-ahafo').focus();
    expect(await page.locator('#map-region-ahafo').evaluate((el) => el.matches(':focus-visible'))).toBe(true);
    await expectFill('#map-region-ahafo use', 'rgb(0, 51, 77)');
    await expectFill(label('region-ahafo'), 'rgb(255, 255, 255)');
    // Choosing a region beats hover: it stays navy with a white label while the pointer is over it.
    await page.locator('#map-region-oti').click();
    if (DETAILS) await expect(page.locator('#map-region-oti')).toHaveAttribute('aria-current', 'true');
    else await expect(page).toHaveURL(/#region-oti$/);
    await page.locator('#map-region-oti').hover();
    await expectFill('#map-region-oti use', 'rgb(0, 51, 77)');
    await expectFill(label('region-oti'), 'rgb(255, 255, 255)');
  });

  test('the map is one tab stop; the arrow keys go from region to region alphabetically, and Enter shows the region', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
    expect(await page.locator('.docs-map__region[tabindex="0"]').count()).toBe(1);
    await page.locator('#map-region-ahafo').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#map-region-ashanti')).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('#map-region-western-north')).toBeFocused();
    await page.keyboard.press('Enter');
    if (DETAILS) {
      // A card of its facts beside it; Escape shuts it and focus goes back to the region.
      const panel = page.locator('#docs-regionpanel');
      await expect(panel).toBeVisible();
      await expect(panel).toContainText('Western North');
      await expect(panel).toContainText('Sefwi Wiawso');
      await page.keyboard.press('Escape');
      await expect(panel.locator('.docs-regionpanel__body')).toBeHidden();
      await expect(page.locator('#map-region-western-north')).toBeFocused();
      return;
    }
    await expect(page).toHaveURL(/#region-western-north$/);
    const row = page.locator('#region-western-north');
    await expect(row).toContainText('Sefwi Wiawso');
    await expect(row.getByRole('link', { name: /Back to the map/ })).toBeVisible();
    await expect(page.locator('#map-region-western-north')).toHaveClass(/is-listed/);
  });

  test('the map\'s labels stay inside the map with the docs font blocked', async ({ page }) => {
    await page.route('**/*.woff2', (route) => route.abort());
    await page.goto('/index.html');
    const box = (await page.locator('.docs-map__svg').boundingBox())!;
    const labels = await page.locator('.docs-map__labels--full .docs-map__label').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
    expect(labels).toHaveLength(16);
    for (const [l, t, r, b] of labels) {
      expect(l).toBeGreaterThanOrEqual(box.x - 24);
      expect(r).toBeLessThanOrEqual(box.x + box.width + 24);
      expect(t).toBeGreaterThanOrEqual(box.y - 24);
      expect(b).toBeLessThanOrEqual(box.y + box.height + 24);
    }
  });
});

test('without JavaScript, every region is a link to its row in the list', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto('/index.html');
  await expect(page.locator('.docs-map__region')).toHaveCount(16);
  await page.locator('#map-region-oti').click();
  await expect(page).toHaveURL(/#region-oti$/);
  await expect(page.locator('#region-oti')).toContainText('Dambai');
  await context.close();
});

test('on a phone, a tap on the picture goes to the region\'s row', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/index.html');
  await expect(page.locator('.docs-map__svg')).toBeHidden();
  await page.locator('.docs-map__pic[data-region="region-bono-east"]').dispatchEvent('click');
  if (DETAILS) await expect(page.locator('#region-bono-east details')).toHaveAttribute('open', '');
  else await expect(page).toHaveURL(/#region-bono-east$/);
  const top = await page.locator('#region-bono-east').evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(top).toBeLessThan(844);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await context.close();
});

test('with the details off, the homepage shows each region\'s name and capital only', async ({ page }) => {
  test.skip(DETAILS, 'the region details are on in this build');
  await page.goto('/index.html');
  const list = page.locator('.docs-regionlist');
  await expect(list.locator('.docs-regionlist__item')).toHaveCount(16);
  await expect(list.locator('details, img, svg')).toHaveCount(0);
  await expect(page.locator('#docs-regionpanel')).toHaveCount(0);
  for (const word of ['Festivals', 'Languages include', 'Hogbetsotso', 'Wli Falls']) await expect(page.locator('main')).not.toContainText(word);
  await expect(page.locator('.docs-map__credit')).toContainText('Region boundaries: geoBoundaries (gbOpen), from © OpenStreetMap contributors (ODbL).');
});

test('with the details on, every region has its facts, marked as a draft; the withheld drawings stay out', async ({ page }) => {
  test.skip(!DETAILS, 'the region details are off in this build');
  await page.goto('/index.html');
  const list = page.locator('.docs-regionlist');
  await expect(list.locator('.docs-regionlist__item')).toHaveCount(16);
  await expect(list.locator('.docs-regionlist__item details')).toHaveCount(16);
  await expect(page.locator('#docs-regionpanel')).toHaveCount(1);
  await expect(page.locator('main')).toContainText('Festivals');
  await expect(page.locator('main')).toContainText('to be checked by people from each region');
  // Savannah's and Upper West's drawings wait for their custodians.
  expect(await page.locator('main').innerHTML()).not.toMatch(/regions\/(savannah|upper-west)\.svg/);
  await expect(page.locator('.docs-map__credit')).toContainText('Region boundaries: geoBoundaries (gbOpen), from © OpenStreetMap contributors (ODbL).');
});

test('the homepage does not move as its scripts arrive late, on a phone (CLS 0)', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.route('**/*.js', async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
  await page.addInitScript(() => {
    (window as unknown as { cls: number }).cls = 0;
    new PerformanceObserver((list) => { for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/index.html');
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBe(0);
  await context.close();
});
