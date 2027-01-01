// The map of the 16 regions on regions.html (docs/regions.mjs, docs/regions.js), as docs/map/region-review.json builds it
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
    await page.goto('/regions.html');
    const tip = page.locator('#docs-map-tip');
    await page.locator('#map-region-volta').hover();
    await expect(tip).toBeVisible();
    await expect(tip).toHaveText('Volta, capital Ho');
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
  });

  test('hover previews a region in pale gold; focus and the chosen region stay navy', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/regions.html');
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
    await page.goto('/regions.html');
    expect(await page.locator('.docs-map__region[tabindex="0"]').count()).toBe(1);
    await page.locator('#map-region-ahafo').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#map-region-ashanti')).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('#map-region-western-north')).toBeFocused();
    await page.keyboard.press('Enter');
    if (DETAILS) {
      // A card of its facts beside it; Escape shuts it, clears the selection and returns focus to the region.
      const panel = page.locator('#docs-regionpanel');
      const region = page.locator('#map-region-western-north');
      await expect(panel).toBeVisible();
      await expect(panel).toContainText('Western North');
      await expect(panel).toContainText('Sefwi Wiawso');
      await page.keyboard.press('Escape');
      await expect(panel).not.toHaveClass(/is-active/);
      await expect(region).not.toHaveAttribute('aria-current', 'true');
      await expect(region).not.toHaveClass(/is-listed/);
      await expect(page.locator('.docs-map__ring--sel')).not.toHaveAttribute('href', /.+/);
      await expect(page.locator('.docs-map__labels--full .docs-map__label[data-region="region-western-north"]')).not.toHaveClass(/is-selected/);
      await expect(page.locator('#region-western-north details')).not.toHaveAttribute('open', '');
      await expect(region).toBeFocused();
      return;
    }
    await expect(page).toHaveURL(/#region-western-north$/);
    const row = page.locator('#region-western-north');
    await expect(row).toContainText('Sefwi Wiawso');
    await expect(row.getByRole('link', { name: /Back to the map/ })).toBeVisible();
    await expect(page.locator('#map-region-western-north')).toHaveClass(/is-listed/);
  });

  test('a chosen region can be deselected by choosing it again, Close, Escape or a click outside', async ({ page }) => {
    test.skip(!DETAILS, 'the region details are off in this build');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/regions.html');
    const region = page.locator('#map-region-volta');
    const panel = page.locator('#docs-regionpanel');
    const label = page.locator('.docs-map__labels--full .docs-map__label[data-region="region-volta"]');
    const ring = page.locator('.docs-map__ring--sel');
    const row = page.locator('#region-volta details');
    const chosen = async () => {
      await expect(panel).toHaveClass(/is-active/);
      await expect(region).toHaveAttribute('aria-current', 'true');
      await expect(region).toHaveClass(/is-listed/);
      await expect(ring).toHaveAttribute('href', '#shape-region-volta');
      await expect(label).toHaveClass(/is-selected/);
      await expect(row).toHaveAttribute('open', '');
    };
    const cleared = async () => {
      await expect(panel).not.toHaveClass(/is-active/);
      await expect(region).not.toHaveAttribute('aria-current', 'true');
      await expect(region).not.toHaveClass(/is-listed/);
      await expect(ring).not.toHaveAttribute('href', /.+/);
      await expect(label).not.toHaveClass(/is-selected/);
      await expect(row).not.toHaveAttribute('open', '');
    };
    await region.click();
    await chosen();
    await region.click();
    await cleared();
    await region.click();
    await chosen();
    await panel.locator('.docs-regionpanel__close').click();
    await cleared();
    await region.click();
    await chosen();
    await page.keyboard.press('Escape');
    await cleared();
    await region.click();
    await chosen();
    await page.locator('.docs-map__hint').click();
    await cleared();
  });

  test('opening another region in the list moves the selection off the open card', async ({ page }) => {
    test.skip(!DETAILS, 'the region details are off in this build');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/regions.html');
    const panel = page.locator('#docs-regionpanel');
    await page.locator('#map-region-volta').click();
    await expect(panel).toContainText('Volta');
    await page.locator('#region-oti details summary').click();
    await expect(panel).not.toHaveClass(/is-active/);
    await expect(page.locator('#map-region-volta')).not.toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#map-region-volta')).not.toHaveClass(/is-listed/);
    await expect(page.locator('#map-region-oti')).toHaveClass(/is-listed/);
    await expect(page.locator('.docs-map__ring--sel')).toHaveAttribute('href', '#shape-region-oti');
    await expect(page.locator('.docs-map__labels--full .docs-map__label[data-region="region-oti"]')).toHaveClass(/is-selected/);
  });

  test('the map\'s labels stay inside the map with the docs font blocked', async ({ page }) => {
    await page.route('**/*.woff2', (route) => route.abort());
    await page.goto('/regions.html');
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
  await page.goto('/regions.html');
  await expect(page.locator('.docs-map__region')).toHaveCount(16);
  await page.locator('#map-region-oti').click();
  await expect(page).toHaveURL(/#region-oti$/);
  await expect(page.locator('#region-oti')).toContainText('Dambai');
  await context.close();
});

// Phones, and tablets up to 64rem (an iPad held upright is 768px to 834px): each shows the picture of the map.
for (const width of [320, 360, 375, 390, 430, 768, 1000]) {
  test(`at ${width}px, a map selection opens its row and returns to the visible map`, async ({ browser, browserName }) => {
    const context = await browser.newContext({ viewport: { width, height: 844 }, ...(browserName !== 'firefox' ? { hasTouch: true, isMobile: true } : {}), reducedMotion: 'reduce' });
    try {
      const page = await context.newPage();
      await page.goto('/regions.html');
      await expect(page.locator('.docs-map__svg')).toBeHidden();
      const shape = page.locator('.docs-map__pic[data-region="region-bono-east"]');
      // Find a point actually painted by this shape, rather than assuming the bounding-box centre lies in it.
      await shape.scrollIntoViewIfNeeded();
      const point = await shape.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        for (let y = Math.max(0, Math.ceil(rect.top)); y < Math.min(innerHeight, rect.bottom); y += 2) {
          for (let x = Math.max(0, Math.ceil(rect.left)); x < Math.min(innerWidth, rect.right); x += 2) {
            if (document.elementFromPoint(x, y) === el) return { x, y };
          }
        }
        return null;
      });
      expect(point).not.toBeNull();
      if (browserName === 'firefox') await page.mouse.click(point!.x, point!.y);
      else await page.touchscreen.tap(point!.x, point!.y);
      const row = page.locator('#region-bono-east');
      if (DETAILS) {
        await expect(row.locator('details')).toHaveAttribute('open', '');
        await expect(row.locator('summary')).toBeFocused();
      } else await expect(page).toHaveURL(/#region-bono-east$/);
      await expect(row).toBeInViewport();
      const back = row.getByRole('link', { name: /Back to the map/ });
      await expect(back).toHaveCount(1);
      await expect(back).toBeVisible();
      await expect(back).toHaveAttribute('href', '#docs-regions-map');
      expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      if (browserName === 'firefox') await back.click();
      else await back.tap();
      await expect(page).toHaveURL(/#docs-regions-map$/);
      await expect(page.locator('.docs-map__picture')).toBeInViewport();
      await expect(page.locator('#docs-regions-map')).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    } finally {
      await context.close();
    }
  });
}

test('from 64rem, "Back to the map" goes back to the region on the map, not to the map as a whole', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto('/regions.html');
    await page.locator('#map-region-oti').click();
    const back = page.locator('#region-oti').getByRole('link', { name: /Back to the map/ });
    await expect(back).toHaveCount(1); // the phone link is hidden here, so a screen reader hears one
    await expect(back).toHaveAttribute('href', '#map-region-oti');
    await back.click();
    await expect(page).toHaveURL(/#map-region-oti$/);
    await expect(page.locator('#map-region-oti')).toBeInViewport();
  } finally {
    await context.close();
  }
});

test('an open row keeps one working "Back to the map" as the screen crosses 64rem', async ({ browser }) => {
  test.skip(!DETAILS, 'plain rows show their link only as the address\'s target');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto('/regions.html');
    const row = page.locator('#region-ashanti');
    await row.locator('summary').click();
    const back = row.getByRole('link', { name: /Back to the map/ });
    await expect(back).toHaveCount(1);
    await expect(back).toHaveAttribute('href', '#docs-regions-map');
    // Turned to landscape, or a window made wider: the desktop map is shown, and the link goes to its region.
    await page.setViewportSize({ width: 1280, height: 844 });
    await page.goto('/regions.html#region-ashanti');
    await expect(back).toHaveCount(1);
    await expect(back).toHaveAttribute('href', '#map-region-ashanti');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(back).toHaveCount(1);
    await expect(back).toHaveAttribute('href', '#docs-regions-map');
  } finally {
    await context.close();
  }
});

test('a phone list disclosure has a working return link without JavaScript', async ({ browser }) => {
  test.skip(!DETAILS, 'plain rows do not have disclosures');
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 740 }, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto('/regions.html');
    const row = page.locator('#region-ahafo');
    await row.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(row.locator('details')).toHaveAttribute('open', '');
    const back = row.getByRole('link', { name: /Back to the map/ });
    await expect(back).toBeVisible();
    await back.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#docs-regions-map$/);
    await expect(page.locator('.docs-map__picture')).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  } finally {
    await context.close();
  }
});

test('with the details off, the regions page shows each region\'s name and capital only', async ({ page }) => {
  test.skip(DETAILS, 'the region details are on in this build');
  await page.goto('/regions.html');
  const list = page.locator('.docs-regionlist');
  await expect(list.locator('.docs-regionlist__item')).toHaveCount(16);
  await expect(list.locator('details, img, svg')).toHaveCount(0);
  await expect(page.locator('#docs-regionpanel')).toHaveCount(0);
  for (const word of ['Festivals', 'Languages include', 'Hogbetsotso', 'Wli Falls']) await expect(page.locator('main')).not.toContainText(word);
  await expect(page.locator('.docs-map__credit')).toContainText('Region boundaries: geoBoundaries (gbOpen), from © OpenStreetMap contributors (ODbL).');
});

test('with the details on, every region has its facts, marked as a draft; the withheld drawings stay out', async ({ page }) => {
  test.skip(!DETAILS, 'the region details are off in this build');
  await page.goto('/regions.html');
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

for (const path of ['/index.html', '/regions.html']) test(`${path} does not move as its scripts arrive late, on a phone (CLS 0)`, async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.route('**/*.js', async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
  await page.addInitScript(() => {
    (window as unknown as { cls: number }).cls = 0;
    new PerformanceObserver((list) => { for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto(path);
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBe(0);
  await context.close();
});

test('the homepage has no map and no list of regions, and links to the regions page', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('.docs-map, .docs-regionlist')).toHaveCount(0);
  await page.locator('.docs-hero').getByRole('link', { name: 'Government websites serve people in all 16 regions' }).click();
  await expect(page).toHaveURL(/regions\.html$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The 16 regions');
});
