// The components index (0.6.2): cards in GGDS's groups, each with a live preview of the component's first example from
// 48rem (a compact list on phones), a "Filter by name" box where close spellings count, and filter chips made from
// GGDS's own metadata (docs/catalogue.mjs, docs/catalogue.js, docs/previews.mjs).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadAllPreviews } from './previews.ts';

// What the chips should count, read here from the same files the build reads: each guidance.html's group and
// status, and each component.json's javascript (null, "Optional…" or "Needed…").
const dir = fileURLToPath(new URL('../../packages/html/components/', import.meta.url));
const COMPONENTS = readdirSync(dir).filter((d) => !d.startsWith('.')).map((slug) => {
  const meta = readFileSync(`${dir}${slug}/guidance.html`, 'utf8').match(/^<!--([\s\S]*?)-->/)![1];
  const get = (k: string) => meta.match(new RegExp(`(?:^|;)\\s*${k}:\\s*([^;]+)`))?.[1]?.trim();
  const js = JSON.parse(readFileSync(`${dir}${slug}/component.json`, 'utf8')).javascript as string | null;
  return { slug, group: (get('group') ?? 'Content').toLowerCase().replace(/\s+/g, '-'), status: get('status') ?? 'beta', noJs: js === null || /^Optional/.test(js) };
});
const count = (f: (c: (typeof COMPONENTS)[number]) => boolean) => COMPONENTS.filter(f).length;
const shown = (n: number) => `${n} ${n === 1 ? 'component' : 'components'} shown`;
const URL_ = '/components/index.html';
const chip = (page: Page, name: string) => page.locator(`.docs-chip[data-filter="${name}"]`);
const visibleCards = (page: Page) => page.locator('.docs-card:visible');
const NAMES = COMPONENTS.length; // every card
const nameBox = (page: Page) => page.getByLabel('Filter by name');
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 768;
const openFilters = async (page: Page) => {
  if (isPhone(page)) await page.getByRole('button', { name: /^Show filters/ }).click();
};

test('the counts are GGDS’s own: 48 components, four groups, three statuses, four that need JavaScript', () => {
  expect(COMPONENTS).toHaveLength(48);
  expect(new Set(COMPONENTS.map((c) => c.group)).size).toBe(4);
  expect(count((c) => !c.noJs)).toBe(4);
});

test('each chip shows its count, and filters to exactly that many; there are no group chips', async ({ page }) => {
  await page.goto(URL_);
  await openFilters(page);
  await expect(page.locator('.docs-filters__count')).toHaveText(shown(NAMES));
  await expect(page.locator('.docs-chip')).toHaveCount(4);
  const expected: [string, number][] = [
    ...['stable', 'beta', 'alpha'].map((s) => [s, count((c) => c.status === s)] as [string, number]),
    ['no-javascript', count((c) => c.noJs)],
  ];
  for (const [name, n] of expected) {
    await expect(chip(page, name).locator('.docs-chip__n'), name).toHaveText(String(n));
    await chip(page, name).click();
    await expect(chip(page, name)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.docs-filters__count')).toHaveText(shown(n));
    await expect(visibleCards(page)).toHaveCount(n);
    await chip(page, name).click();
    await expect(chip(page, name)).toHaveAttribute('aria-pressed', 'false');
  }
  await expect(visibleCards(page)).toHaveCount(NAMES);
});

test('any chip in a row matches, and every row must match; empty groups hide with their jump links', async ({ page }) => {
  await page.goto(URL_);
  await openFilters(page);
  await chip(page, 'stable').click();
  await chip(page, 'beta').click();
  await expect(visibleCards(page)).toHaveCount(count((c) => c.status === 'stable' || c.status === 'beta'));
  await chip(page, 'no-javascript').click();
  await expect(visibleCards(page)).toHaveCount(count((c) => (c.status === 'stable' || c.status === 'beta') && c.noJs));
  expect(new URL(page.url()).hash).toBe('');
  // Groups with nothing left hide, with their jump links.
  await chip(page, 'beta').click();
  for (const g of ['page-structure', 'navigation', 'forms', 'content']) {
    const empty = count((c) => c.group === g && c.status === 'stable' && c.noJs) === 0;
    await expect(page.locator(`[data-filter-section="${g}"]`)).toBeVisible({ visible: !empty });
    await expect(page.locator(`.docs-jump a[href="#${g}"]`)).toBeVisible({ visible: !empty });
  }
});

test('Filter by name: close spellings and the start of a word count, and it works with the chips', async ({ page }) => {
  await page.goto(URL_);
  const names = () => page.locator('.docs-card:visible .docs-card__link').allTextContents();
  await nameBox(page).fill('buton');
  await expect(page.locator('.docs-filters__count')).toHaveText(shown(1));
  expect(await names()).toEqual(['Button']);
  await nameBox(page).fill('nav');
  await expect(visibleCards(page)).toHaveCount(2);
  expect(await names()).toEqual(['Header and main navigation', 'Side navigation']);
  await nameBox(page).fill('pasword');
  expect(await names()).toEqual(['Password input']);
  await nameBox(page).fill('date input');
  expect(await names()).toEqual(['Date input']);
  // Short words must be exact or the start of a word: "xq" finds nothing.
  await nameBox(page).fill('xq');
  await expect(page.locator('.docs-filters__count')).toHaveText(`${shown(0)}. Try fewer filters or another spelling.`);
  for (const g of ['page-structure', 'navigation', 'forms', 'content']) await expect(page.locator(`.docs-jump a[href="#${g}"]`)).toBeHidden();
  // With a chip: both must match. The name is not put in the address.
  await nameBox(page).fill('input');
  const inputs = await visibleCards(page).count();
  expect(inputs).toBeGreaterThan(2);
  await openFilters(page);
  await chip(page, 'alpha').click();
  await expect(visibleCards(page)).not.toHaveCount(inputs);
  for (const t of await names()) expect(t.toLowerCase()).toContain('input');
  expect(new URL(page.url()).hash).toBe('#alpha');
});

test('the count is brought into view when a filter changes and it is off the screen', async ({ page }) => {
  await page.goto(URL_);
  await openFilters(page);
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 420 });
  await page.evaluate(() => { document.querySelector('.docs-filters__input')!.scrollIntoView({ block: 'end', behavior: 'instant' }); });
  await expect(page.locator('.docs-filters__foot')).not.toBeInViewport();
  await nameBox(page).focus({ preventScroll: true } as never);
  await nameBox(page).pressSequentially('tab');
  await expect(page.locator('.docs-filters__foot')).toBeInViewport();
});

test('one chip on puts its name in the address, and the address turns it on', async ({ page }) => {
  await page.goto(URL_);
  await openFilters(page);
  await chip(page, 'alpha').click();
  expect(new URL(page.url()).hash).toBe('#alpha');
  expect(new URL(page.url()).search).toBe('');
  await chip(page, 'no-javascript').click();
  expect(new URL(page.url()).hash).toBe('');
  await chip(page, 'alpha').click();
  expect(new URL(page.url()).hash).toBe('#no-javascript');

  await page.goto(`${URL_}#alpha`);
  await expect(chip(page, 'alpha')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.docs-chip[aria-pressed="true"]')).toHaveCount(1);
  await expect(visibleCards(page)).toHaveCount(count((c) => c.status === 'alpha'));
  // Following a link to another filter on the same page.
  await page.evaluate(() => { location.hash = 'stable'; });
  await expect(chip(page, 'stable')).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(page, 'alpha')).toHaveAttribute('aria-pressed', 'false');
  await expect(visibleCards(page)).toHaveCount(count((c) => c.status === 'stable'));
});

test('a group’s address (the footer’s links) goes to its heading, with nothing filtered', async ({ page }) => {
  for (const g of ['forms', 'content']) {
    await page.goto(`${URL_}#${g}`);
    await expect(page.locator('.docs-filters')).not.toHaveAttribute('data-pending');
    await expect(page.locator(`#${g}`)).toBeInViewport();
    await expect(visibleCards(page)).toHaveCount(NAMES);
    await expect(page.locator('.docs-chip[aria-pressed="true"]')).toHaveCount(0);
    expect(new URL(page.url()).hash).toBe(`#${g}`);
  }
});

test('a malformed or unknown address filters nothing and breaks nothing', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const hash of ['%E0%A4%A', 'status', 'nothing-here']) {
    await page.goto(`${URL_}#${hash}`);
    await expect(page.locator('.docs-filters')).not.toHaveAttribute('data-pending');
    await expect(visibleCards(page)).toHaveCount(NAMES);
    await expect(page.locator('.docs-chip[aria-pressed="true"]')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('Clear filters turns every chip off, empties the name box, clears the address and moves focus to the name box', async ({ page }) => {
  await page.goto(`${URL_}#beta`);
  const clear = page.getByRole('button', { name: 'Clear filters' });
  await expect(clear).toBeVisible();
  await openFilters(page);
  await chip(page, 'no-javascript').click();
  await nameBox(page).fill('input');
  await clear.click();
  await expect(page.locator('.docs-chip[aria-pressed="true"]')).toHaveCount(0);
  await expect(nameBox(page)).toHaveValue('');
  await expect(visibleCards(page)).toHaveCount(NAMES);
  await expect(clear).toBeHidden();
  expect(new URL(page.url()).hash).toBe('');
  await expect(nameBox(page)).toBeFocused();
});

test('the chips work from the keyboard', async ({ page, browserName }) => {
  await page.goto(URL_);
  await openFilters(page);
  await chip(page, 'stable').focus();
  await page.keyboard.press('Space');
  await expect(chip(page, 'stable')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  await expect(chip(page, 'stable')).toHaveAttribute('aria-pressed', 'false');
  // WebKit, like Safari by default, does not stop on buttons with Tab.
  if (browserName === 'webkit') return;
  await page.keyboard.press('Tab');
  await expect(chip(page, 'beta')).toBeFocused();
});

test('on a phone: a compact list with no previews fetched, the name box shown and the chips folded', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/assets/previews/')) requests.push(r.url()); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(URL_);
  await expect(page.locator('.docs-card__shot:visible')).toHaveCount(0);
  for (let y = 0; y <= await page.evaluate(() => document.documentElement.scrollHeight); y += 800) {
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(20);
  }
  await page.waitForTimeout(300);
  expect(requests).toEqual([]);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(nameBox(page)).toBeVisible();
  const toggle = page.locator('.docs-filters__toggle');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(chip(page, 'alpha')).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toHaveText('Hide filters');
  await chip(page, 'alpha').click();
  await expect(toggle).toHaveText('Hide filters, 1 on');
  await toggle.click();
  await expect(chip(page, 'alpha')).toBeHidden();
  await expect(toggle).toHaveText('Show filters, 1 on');
  // From 48rem: the chips always show, and the previews arrive.
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(toggle).toBeHidden();
  await expect(chip(page, 'alpha')).toBeVisible();
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.locator('.docs-card__shot.docs-has-preview').first()).toBeVisible();
});

test('previews: every card gets one, inert and hidden from assistive technology, with no clashing id or broken reference', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(URL_);
  expect(await loadAllPreviews(page)).toBe(NAMES);
  const report = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    const broken: string[] = [];
    for (const el of document.querySelectorAll('[for], [aria-labelledby], [aria-describedby], [aria-controls], [aria-errormessage], [headers], [list]')) {
      for (const a of ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-errormessage', 'headers', 'list']) {
        for (const ref of (el.getAttribute(a) ?? '').split(/\s+/).filter(Boolean)) if (!document.getElementById(ref)) broken.push(`${a}=${ref}`);
      }
    }
    for (const a of document.querySelectorAll('a[href^="#"]')) {
      const h = decodeURIComponent(a.getAttribute('href')!.slice(1));
      if (h && !document.getElementById(h)) broken.push(`href=#${h}`);
    }
    const boxes = [...document.querySelectorAll('.docs-card__shot')];
    const notHidden = boxes.filter((b) => b.getAttribute('aria-hidden') !== 'true' || !b.hasAttribute('inert')).length;
    const focusable = [...document.querySelectorAll('.docs-card__page :is(a[href], button, input, select, textarea, summary, iframe, [tabindex])')]
      .filter((e) => e.getAttribute('tabindex') !== '-1').map((e) => e.outerHTML.slice(0, 80));
    const live = document.querySelectorAll('.docs-card__page :is([role="alert"], [role="status"], [aria-live], script, [style], main)').length;
    return { dupes, broken, notHidden, focusable, live };
  });
  expect(report.dupes).toEqual([]);
  expect(report.broken).toEqual([]);
  expect(report.notHidden).toBe(0);
  expect(report.focusable).toEqual([]);
  expect(report.live).toBe(0);
});

test('the previews come in one request, only when a card is near the screen', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/assets/previews/')) requests.push(r.url()); });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(URL_);
  await expect(page.locator('.docs-card__shot.docs-has-preview').first()).toBeVisible();
  expect(await page.locator('.docs-card__shot.docs-has-preview').count()).toBeLessThan(NAMES);
  await loadAllPreviews(page);
  expect(requests).toHaveLength(1);
  expect(requests[0]).toMatch(/\/assets\/previews\/components\.json$/);
});

test('axe finds nothing with every preview in and filters on, at 1440 and 390', async ({ page, browserName }, info) => {
  test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'axe runs once, in Chromium, at both widths');
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(URL_);
    await loadAllPreviews(page);
    await nameBox(page).fill('in');
    await openFilters(page);
    await chip(page, 'alpha').click();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${width}px ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  }
});

for (const width of [390, 1440]) {
  test(`the page does not move as its scripts and previews arrive late, at ${width} (CLS 0)`, async ({ browser, browserName }) => {
    test.skip(browserName !== 'chromium', 'layout shifts are measured in Chromium only');
    const context = await browser.newContext({ viewport: { width, height: 844 } });
    const page = await context.newPage();
    await page.route(/\.(js|json)$/, async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
    await page.addInitScript(() => {
      (window as unknown as { cls: number }).cls = 0;
      new PerformanceObserver((list) => { for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(URL_);
    await expect(page.locator('.docs-filters')).not.toHaveAttribute('data-pending', { timeout: 10_000 });
    if (width >= 768) await expect(page.locator('.docs-card__shot.docs-has-preview').first()).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBe(0);
    await context.close();
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every component is listed as text, with no filters and no preview boxes', async ({ page }) => {
    await page.goto(URL_);
    await expect(page.locator('.docs-card')).toHaveCount(NAMES);
    await expect(visibleCards(page)).toHaveCount(NAMES);
    await expect(page.locator('.docs-card__link:visible')).toHaveCount(NAMES);
    await expect(page.locator('.docs-filters')).toBeHidden();
    await expect(page.locator('.docs-filters__foot')).toBeHidden();
    await expect(page.locator('.docs-card__shot:visible')).toHaveCount(0);
    for (const g of ['page-structure', 'navigation', 'forms', 'content', 'status']) await expect(page.locator(`#${g}`)).toBeVisible();
  });
});
