// The page-not-found page, and the spot drawings (docs/spots.mjs). The drawings are switched off until the
// illustrator signs them off (docs/illustrations/sign-off.json): the drawing checks run on a build with them on
// (ILLUSTRATIONS=1 pnpm run build:docs) and check that a page without a drawing has no credit either.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const PLACES = ['404.html', 'contribute.html', 'patterns/addresses.html', 'components/field.html', 'make-a-website.html', 'index.html'];
const SIZES = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
const CREDIT = 'Illustrations by Gemini-DNA, CC BY 4.0';

const axe = async (page: Page) => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze())
  .violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);

test.describe('page not found', () => {
  for (const size of SIZES) {
    test(`404.html at ${size.width}: axe, no CSP violation, a search form and the main sections`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: size });
      const page = await context.newPage();
      const csp: string[] = [];
      page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text()); });
      await page.goto('/404.html');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
      expect(await axe(page)).toEqual([]);
      expect(csp).toEqual([]);
      const links = page.locator('main .docs-prose a');
      await expect(links).toHaveText(['Get started', 'Make a website', 'Components', 'Patterns', 'Foundations', 'Standards', 'Contribute', 'The homepage']);
      for (const href of await links.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))) expect((await page.request.get(href)).status(), href).toBe(200);
      const form = page.getByRole('search', { name: 'Search the documentation' });
      await form.getByLabel('Search the GGDS documentation').fill('button');
      await form.getByRole('button', { name: 'Search' }).click();
      await expect(page).toHaveURL(/\/search\.html\?q=button$/);
      await context.close();
    });
  }
});

test.describe('page not found at a missing address, at any depth, as GitHub Pages serves it', () => {
  // GitHub Pages serves 404.html at the missing address itself (https://ghana-gds.github.io/ggds/components/old.html),
  // so its links start at /ggds/; scripts/serve.mjs does the same for /ggds/… addresses.
  for (const size of SIZES) {
    test(`/ggds/components/no-such-page.html at ${size.width}: styled, every link resolves, axe 0`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: size });
      const page = await context.newPage();
      const csp: string[] = [];
      const failed: string[] = [];
      page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text()); });
      page.on('response', (r) => { if (r.status() >= 400 && r.request().resourceType() !== 'document') failed.push(`${r.status()} ${r.url()}`); });
      const response = await page.goto('/ggds/components/no-such-page.html');
      expect(response!.status()).toBe(404);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
      // The documentation's stylesheet loaded: the page is on its warm paper and the heading in the docs typeface.
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(251, 248, 242)');
      expect(await page.evaluate(() => [...document.styleSheets].filter((s) => s.href && s.cssRules.length > 0).map((s) => new URL(s.href!).pathname))).toEqual(expect.arrayContaining(['/ggds/assets/docs.css', '/ggds/assets/ggds.css']));
      expect(failed).toEqual([]);
      expect(csp).toEqual([]);
      expect(await axe(page)).toEqual([]);
      const hrefs = await page.locator('a[href]').evaluateAll((as) => [...new Set(as.map((a) => (a as HTMLAnchorElement).href).filter((h) => h.startsWith(location.origin)).map((h) => h.split('#')[0]).filter((h) => h !== location.href.split('#')[0]))]);
      expect(hrefs.length).toBeGreaterThan(20);
      for (const href of hrefs) expect((await page.request.get(href)).status(), href).toBe(200);
      const form = page.getByRole('search', { name: 'Search the documentation' });
      await form.getByLabel('Search the GGDS documentation').fill('button');
      await form.getByRole('button', { name: 'Search' }).click();
      await expect(page).toHaveURL(/\/ggds\/search\.html\?q=button$/);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Search');
      await context.close();
    });
  }

  test('other missing addresses keep the plain answer', async ({ page }) => {
    const response = await page.request.get('/components/no-such-page.html');
    expect(response.status()).toBe(404);
    expect(await response.text()).toBe('Not found');
  });
});

test.describe('spot drawings', () => {
  for (const path of PLACES) {
    for (const size of SIZES) {
      test(`${path} at ${size.width}: one drawing at most, decorative, on its own ground, the right size, and the credit only with it`, async ({ browser }) => {
        // An axe scan of a whole page in its own context: on the biggest pages (Field: about 2,500 elements and 7
        // example frames) Firefox and WebKit can pass 30 seconds when every worker is busy, though the page loads in
        // about a second. Three times the time, for this check only.
        test.slow();
        const context = await browser.newContext({ viewport: size });
        const page = await context.newPage();
        await page.goto(`/${path}`);
        const spots = page.locator('.docs-spot');
        const n = await spots.count();
        const credit = page.locator('.docs-credit');
        if (n === 0) {
          await expect(credit).toHaveCount(0);
          await expect(page.locator('main')).not.toContainText('Illustrations by');
          await context.close();
          return;
        }
        expect(n).toBe(1);
        await expect(credit).toHaveText(CREDIT);
        const svg = spots.locator('svg');
        await expect(svg).toHaveAttribute('aria-hidden', 'true');
        expect(Math.round((await svg.boundingBox())!.width)).toBe(size.width >= 768 ? 88 : 64);
        await expect(page.locator('.docs-hero .docs-spot')).toHaveCount(0);
        // Its ground is the colour of the section behind it.
        const [ground, behind] = await spots.evaluate((s) => {
          const probe = document.createElement('span');
          probe.style.backgroundColor = 'var(--illus-ground)';
          s.append(probe);
          const g = getComputedStyle(probe).backgroundColor;
          probe.remove();
          let e = s.parentElement;
          let bg = 'rgba(0, 0, 0, 0)';
          while (e && (bg = getComputedStyle(e).backgroundColor) === 'rgba(0, 0, 0, 0)') e = e.parentElement;
          return [g, bg];
        });
        expect(ground).toBe(behind);
        expect(await axe(page)).toEqual([]);
        await context.close();
      });
    }
  }

  test('a drawing draws on once as it comes into view, and stays still with reduced motion or forced colours', async ({ browser }) => {
    const moving = await browser.newContext({ viewport: { width: 390, height: 844 } });
    let page = await moving.newPage();
    await page.goto('/contribute.html');
    test.skip(await page.locator('.docs-spot').count() === 0, 'the drawings are off in this build');
    await expect(page.locator('.docs-spot svg')).toHaveClass(/illus--play/);
    await moving.close();
    for (const options of [{ reducedMotion: 'reduce' as const }, { forcedColors: 'active' as const }]) {
      const still = await browser.newContext({ viewport: { width: 390, height: 844 }, ...options });
      page = await still.newPage();
      for (const path of ['contribute.html', 'index.html']) {
        await page.goto(`/${path}`);
        const svg = page.locator('.docs-spot svg');
        await svg.scrollIntoViewIfNeeded();
        await page.waitForTimeout(400);
        await expect(svg).not.toHaveClass(/illus--(pending|play)/);
        const line = svg.locator('[pathLength]').first();
        expect(await line.evaluate((p) => getComputedStyle(p).animationName)).toBe('none');
        expect(await line.evaluate((p) => getComputedStyle(p).strokeDasharray)).toBe('none');
      }
      await still.close();
    }
  });

  test('the signpost on 404.html stays still: it sits above a form', async ({ page }) => {
    await page.goto('/404.html');
    test.skip(await page.locator('.docs-spot').count() === 0, 'the drawings are off in this build');
    await page.waitForTimeout(400);
    await expect(page.locator('.docs-spot svg')).toHaveAttribute('data-illus-static', '');
    await expect(page.locator('.docs-spot svg')).not.toHaveClass(/illus--(pending|play)/);
  });

  for (const path of ['404.html', 'contribute.html', 'components/field.html', 'index.html']) {
    test(`${path} does not move as its scripts arrive late, on a phone (CLS 0)`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      await page.route('**/*.js', async (route) => { await new Promise((r) => setTimeout(r, 1000)); await route.continue(); });
      await page.addInitScript(() => {
        (window as unknown as { cls: number }).cls = 0;
        new PerformanceObserver((list) => { for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(`/${path}`);
      await page.waitForTimeout(2000);
      expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBe(0);
      await context.close();
    });
  }
});
