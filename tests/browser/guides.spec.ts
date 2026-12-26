// Guide pages, the Foundations split and "Where it's used" (0.6.2, stage 9): the section's side menu (a row of links
// on phones for Get started only), previous and next, What's new's versions, jump links that glide only for people who
// have not asked for less motion, and each component page's strip of the patterns that use it (docs/previews.js).
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadAllPreviews } from './previews.ts';

const pdir = fileURLToPath(new URL('../../packages/html/patterns/', import.meta.url));
const USING_BUTTON = readdirSync(pdir).filter((d) => !d.startsWith('.'))
  .filter((p) => /components:\s*[^;>]*\bbutton\b/.test(readFileSync(`${pdir}${p}/guidance.html`, 'utf8').split('-->')[0]!)).length;

test.describe('a guide page', () => {
  test('has its section\'s side menu on wide screens, marking the page, and previous and next in the section', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/accessibility.html');
    const menu = page.getByRole('navigation', { name: 'Pages in About GGDS' });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Accessibility statement' })).toHaveAttribute('aria-current', 'page');
    const pager = page.getByRole('navigation', { name: 'Previous and next pages' });
    await expect(pager.getByRole('link', { name: /Previous Fast pages/ })).toHaveAttribute('href', 'performance.html');
    await expect(pager.getByRole('link', { name: /Next Contribute/ })).toHaveAttribute('href', 'contribute.html');
  });

  test('on a phone, the side menu gives way, except Get started\'s, a row of links above the title', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/framework.html');
    await expect(page.getByRole('navigation', { name: 'Pages in Standards' })).toBeHidden();
    await page.goto('/get-started/content.html');
    const tabs = page.getByRole('navigation', { name: 'Pages in Get started' });
    await expect(tabs).toBeVisible();
    const [tabsBox, h1Box] = [await tabs.boundingBox(), await page.locator('h1').boundingBox()];
    expect(tabsBox!.y).toBeLessThan(h1Box!.y);
    await expect(tabs.getByRole('link', { name: 'For developers' })).toBeInViewport();
  });

  test('What\'s new lists its versions at the top, and each goes to its own place', async ({ page }) => {
    await page.goto('/changelog.html');
    const versions = page.getByRole('navigation', { name: 'Versions' });
    await versions.getByRole('link', { name: /^Version 0\.5\.0/ }).click();
    await expect(page).toHaveURL(/#v0-5-0$/);
    await expect(page.locator('#v0-5-0')).toBeInViewport();
  });
});

test.describe('jump links', () => {
  const behaviour = (page: import('@playwright/test').Page) => page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
  test('glide once something on the page has focus, but a page opened at an address with # lands straight there', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/versions.html#browsers');
    expect(await behaviour(page)).toBe('auto');
    // The browser deals with the # in its next frame, which can come after the page has loaded, and drops the focus then.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    await page.locator('.docs-top a').focus();
    expect(await behaviour(page)).toBe('smooth');
  });

  test('never glide for people who ask for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/versions.html');
    await page.locator('.docs-top a').focus();
    expect(await behaviour(page)).toBe('auto');
  });
});

test('menus keep a regular weight, so the page you are on stands out', async ({ page }) => {
  await page.goto('/versions.html');
  const weights = (links: string) => page.locator(links).evaluateAll((all) => [...new Set(all.map((a) => getComputedStyle(a).fontWeight))]);
  for (const menu of ['.docs-sidenav__link:not([aria-current])', '.docs-contents__list a', '.docs-footer__col li > a']) expect(await weights(menu), menu).toEqual(['400']);
  expect(await weights('.docs-sidenav__link[aria-current]')).toEqual(['600']);
});

test.describe('Foundations', () => {
  test('keeps a section for colour and text, each linking to its own page', async ({ page }) => {
    await page.goto('/foundations.html#contrast');
    await expect(page.locator('#contrast')).toBeInViewport();
    await page.getByRole('link', { name: /^Colour: how GGDS uses it/ }).click();
    await expect(page).toHaveURL(/colour\.html$/);
    await expect(page.locator('h1')).toHaveText('Colour');
    await page.goto('/foundations.html');
    await page.getByRole('link', { name: /^Typography: the fonts/ }).click();
    await expect(page.locator('h1')).toHaveText('Typography');
  });
});

test.describe('"Where it\'s used" on a component page', () => {
  test('shows each pattern\'s step in one request, with the component outlined, inert, and no clashing id', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (r) => { if (r.url().includes('/assets/previews/')) requests.push(r.url()); });
    await page.goto('/components/button.html');
    await expect(page.locator('#used-in ~ .docs-journey .docs-journey__item')).toHaveCount(USING_BUTTON);
    expect(await loadAllPreviews(page)).toBe(USING_BUTTON);
    expect(requests).toEqual([expect.stringMatching(/\/assets\/previews\/components\/button\.json$/)]);
    await expect(page.locator('.docs-journey__page .docs-outline').first()).toBeVisible();
    const report = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
      return {
        dupes: ids.filter((id, i) => ids.indexOf(id) !== i),
        notHidden: [...document.querySelectorAll('.docs-journey__screen')].filter((s) => s.getAttribute('aria-hidden') !== 'true' || !s.hasAttribute('inert')).length,
        focusable: [...document.querySelectorAll('.docs-journey__page :is(a[href], button, input, select, textarea, summary, [tabindex])')].filter((e) => e.getAttribute('tabindex') !== '-1').length,
      };
    });
    expect(report).toEqual({ dupes: [], notHidden: 0, focusable: 0 });
    // Each link goes to the step where the button appears.
    await page.locator('.docs-journey__link', { hasText: 'Take a payment' }).click();
    await expect(page).toHaveURL(/patterns\/take-a-payment\.html#ex-/);
  });
});

test('axe finds nothing on guide pages, Colour, Typography and a component page with its strip in, at 1440 and 390', async ({ page, browserName }, info) => {
  test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'axe runs once, in Chromium, at both widths');
  test.setTimeout(180_000);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/components/button.html', '/colour.html', '/typography.html', '/changelog.html', '/get-started/content.html']) {
      await page.goto(path);
      await loadAllPreviews(page);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => `${width}px ${path} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    }
  }
});

// Typography, Foundations, Versions and some component pages are left out: on them GGDS's own table.js (stacked
// tables) makes Chromium lay out text with inline code again, a shift found before this stage (see STAGE-NOTES, stage 9).
for (const path of ['/components/button.html', '/get-started/content.html', '/colour.html']) {
  test(`${path} does not move as its scripts arrive late, on a phone (CLS 0)`, async ({ browser, browserName }) => {
    test.skip(browserName !== 'chromium', 'layout shifts are measured in Chromium only');
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.route(/\.(js|json)$/, async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
    await page.addInitScript(() => {
      (window as unknown as { cls: number }).cls = 0;
      new PerformanceObserver((list) => { for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(path);
    await page.waitForTimeout(4000);
    expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBe(0);
    await context.close();
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('"Where it\'s used" is a list of links, and guide pages keep their menu and pager', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/components/button.html');
    await expect(page.locator('#used-in ~ .docs-journey .docs-journey__link:visible')).toHaveCount(USING_BUTTON);
    await expect(page.locator('.docs-journey__screen:visible')).toHaveCount(0);
    await page.goto('/colour.html');
    await expect(page.getByRole('navigation', { name: 'Pages in Foundations' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Previous and next pages' })).toBeVisible();
  });
});
