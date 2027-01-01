// The patterns index and pattern pages (0.6.2): chips and "Filter by name" from each pattern's own metadata
// (docs/catalogue.mjs, docs/catalogue.js), and "What people see", every step as a small screen (docs/previews.js).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadAllPreviews } from './previews.ts';

const pdir = fileURLToPath(new URL('../../packages/html/patterns/', import.meta.url));
const cdir = fileURLToPath(new URL('../../packages/html/components/', import.meta.url));
const needsJs = (c: string) => { const j = JSON.parse(readFileSync(`${cdir}${c}/component.json`, 'utf8')).javascript as string | null; return j !== null && !/^Optional/.test(j); };
const PATTERNS = readdirSync(pdir).filter((d) => !d.startsWith('.')).map((slug) => {
  const meta = readFileSync(`${pdir}${slug}/guidance.html`, 'utf8').match(/^<!--([\s\S]*?)-->/)![1];
  const uses = meta.match(/(?:^|;)\s*components:\s*([^;]+)/)![1].split(',').map((x) => x.trim());
  const steps = readdirSync(`${pdir}${slug}/examples`).filter((f) => f.endsWith('.html')).sort();
  return { slug, uses, steps, noJs: !uses.some(needsJs) };
});
const shown = (n: number) => `${n} ${n === 1 ? 'pattern' : 'patterns'} shown`;
const INDEX = '/patterns/index.html';
const chip = (page: Page, name: string) => page.locator(`.docs-chip[data-filter="${name}"]`);
const cards = (page: Page) => page.locator('.docs-card:visible');
const openFilters = async (page: Page) => {
  if ((page.viewportSize()?.width ?? 1440) < 768) await page.getByRole('button', { name: /^Show filters/ }).click();
};

test('the counts are the patterns’ own: 13 patterns, 12 that need no JavaScript', () => {
  expect(PATTERNS).toHaveLength(13);
  expect(PATTERNS.filter((p) => p.noJs)).toHaveLength(12);
});

test.describe('the patterns index', () => {
  test('a "Uses" chip for each component that two or more patterns list, each filtering to that many', async ({ page }) => {
    await page.goto(INDEX);
    await openFilters(page);
    await expect(page.locator('.docs-filters__count')).toHaveText(shown(13));
    const counts = new Map<string, number>();
    for (const p of PATTERNS) for (const u of p.uses) counts.set(u, (counts.get(u) ?? 0) + 1);
    const expected = [...counts.values()].filter((n) => n >= 2).sort((a, b) => b - a);
    await expect(page.locator('.docs-chip:not([data-filter="no-javascript"]) .docs-chip__n')).toHaveText(expected.map(String));
    for (const [name, slug] of [['button', 'button'], ['text-input', 'field'], ['error-summary', 'error-summary'], ['tag', 'tag']]) {
      await chip(page, name).click();
      await expect(cards(page)).toHaveCount(counts.get(slug)!);
      await chip(page, name).click();
    }
    await chip(page, 'no-javascript').click();
    await expect(cards(page)).toHaveCount(12);
    await expect(page.locator('.docs-card:visible .docs-card__link', { hasText: 'Sign in' })).toHaveCount(0);
    // Any chip in a row, every row.
    await chip(page, 'card').click();
    await chip(page, 'tag').click();
    const n = PATTERNS.filter((p) => p.noJs && (p.uses.includes('card') || p.uses.includes('tag'))).length;
    await expect(cards(page)).toHaveCount(n);
    await expect(page.locator('.docs-filters__count')).toHaveText(shown(n));
  });

  test('one chip on is the address, and the address turns it on', async ({ page }) => {
    await page.goto(`${INDEX}#text-input`);
    await expect(chip(page, 'text-input')).toHaveAttribute('aria-pressed', 'true');
    await expect(cards(page)).toHaveCount(PATTERNS.filter((p) => p.uses.includes('field')).length);
    await openFilters(page);
    await chip(page, 'button').click();
    expect(new URL(page.url()).hash).toBe('');
    await chip(page, 'text-input').click();
    expect(new URL(page.url()).hash).toBe('#button');
  });

  test('Filter by name finds close spellings, and Clear filters empties it', async ({ page }) => {
    await page.goto(INDEX);
    const box = page.getByLabel('Filter by name');
    await box.fill('complant');
    await expect(page.locator('.docs-filters__count')).toHaveText(shown(1));
    await expect(page.locator('.docs-card:visible .docs-card__link')).toHaveText(['Let people make a complaint']);
    await box.fill('ask for');
    await expect(cards(page)).toHaveCount(4);
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(box).toHaveValue('');
    await expect(box).toBeFocused();
    await expect(cards(page)).toHaveCount(13);
  });

  test('each pattern lists the components it uses, as links', async ({ page }) => {
    await page.goto(INDEX);
    const card = page.locator('.docs-card', { has: page.locator('a[href="sign-in.html"]') });
    await expect(card.locator('.docs-card__uses a')).toHaveCount(PATTERNS.find((p) => p.slug === 'sign-in')!.uses.length);
    await card.locator('.docs-card__uses a', { hasText: 'Timeout warning' }).click();
    await expect(page).toHaveURL(/\/components\/timeout-warning\.html$/);
  });
});

test.describe('a pattern page', () => {
  test('"What people see" shows every step, each a link to its example', async ({ page }) => {
    for (const p of PATTERNS) {
      await page.goto(`/patterns/${p.slug}.html`);
      const items = page.locator('.docs-journey__item');
      await expect(items, p.slug).toHaveCount(p.steps.length);
      const region = page.locator('.docs-journey__scroller');
      await expect(region).toHaveAttribute('role', 'region');
      expect(await region.getAttribute('aria-label')).not.toBe('What people see');
      await expect(page.locator('.docs-compfacts')).toContainText(`Components${p.uses.length}`);
      await expect(page.locator('.docs-compfacts')).toContainText(p.noJs ? 'Not needed' : 'Needed for');
    }
    await page.goto('/patterns/take-a-payment.html');
    await page.locator('.docs-journey__link').nth(3).click();
    await expect(page).toHaveURL(/#ex-4-not-paid$/);
    await expect(page.locator('#ex-4-not-paid')).toBeInViewport();
  });

  test('the screens come in one request when the strip is near, inert, hidden, and with no clashing id', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (r) => { if (r.url().includes('/assets/previews/')) requests.push(r.url()); });
    await page.goto('/patterns/take-a-payment.html');
    expect(await loadAllPreviews(page)).toBe(5);
    expect(requests).toEqual([expect.stringMatching(/\/assets\/previews\/patterns\/take-a-payment\.json$/)]);
    const report = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
      const broken: string[] = [];
      for (const el of document.querySelectorAll('[for], [aria-labelledby], [aria-describedby], [aria-controls], [aria-errormessage]')) {
        for (const a of ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-errormessage']) {
          for (const ref of (el.getAttribute(a) ?? '').split(/\s+/).filter(Boolean)) if (!document.getElementById(ref)) broken.push(`${a}=${ref}`);
        }
      }
      const screens = [...document.querySelectorAll('.docs-journey__screen')];
      return {
        dupes: ids.filter((id, i) => ids.indexOf(id) !== i),
        broken,
        notHidden: screens.filter((s) => s.getAttribute('aria-hidden') !== 'true' || !s.hasAttribute('inert')).length,
        focusable: [...document.querySelectorAll('.docs-journey__page :is(a[href], button, input, select, textarea, summary, [tabindex])')].filter((e) => e.getAttribute('tabindex') !== '-1').length,
      };
    });
    expect(report).toEqual({ dupes: [], broken: [], notHidden: 0, focusable: 0 });
  });

  test('Previous and Next move one screen, stop at the ends, and the arrow keys work', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/patterns/take-a-payment.html');
    const scroller = page.locator('.docs-journey__scroller');
    const prev = page.getByRole('button', { name: 'Previous screen' });
    const next = page.getByRole('button', { name: 'Next screen' });
    await expect(page.locator('.docs-journey__nav')).not.toHaveAttribute('data-pending');
    await expect(prev).toBeDisabled();
    await expect(next).toBeEnabled();
    await next.click();
    await expect.poll(() => scroller.evaluate((e) => e.scrollLeft)).toBeGreaterThan(100);
    await expect(prev).toBeEnabled();
    // Each click scrolls one screen; the buttons follow the scroll, so wait for it to settle before looking at Next
    // again, or a scroll still on its way to the last screen turns Next off between the look and the click.
    // Settled: under a pixel since the last look (Firefox finishes a snap by fractions of a pixel).
    const settled = async () => {
      let last = -1;
      await expect.poll(async () => { const now = await scroller.evaluate((e) => e.scrollLeft); const still = Math.abs(now - last) < 1; last = now; return still; }, { intervals: [150] }).toBe(true);
    };
    for (let i = 0; i < 6; i++) {
      await settled();
      if (!(await next.isEnabled())) break;
      await next.click();
    }
    await settled();
    await expect(next).toBeDisabled();
    // Focus was on Next when it stopped: it moves to Previous. (In WebKit, as in Safari, a click does not focus a
    // button, so there is no focus to move.)
    if (browserName !== 'webkit') await expect(prev).toBeFocused();
    await scroller.focus();
    const before = await scroller.evaluate((e) => e.scrollLeft);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => scroller.evaluate((e) => e.scrollLeft)).toBeLessThan(before);
  });

  test('each link reached with Tab is wholly inside the strip, not cut off at its edge', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit, like Safari by default, does not stop on links with Tab');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/patterns/take-a-payment.html');
    const scroller = page.locator('.docs-journey__scroller');
    await expect(page.locator('.docs-journey__nav')).not.toHaveAttribute('data-pending');
    await scroller.focus();
    // Tab through every step's link until focus leaves the strip (the screens themselves are inert).
    let seen = 0;
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => {
        const a = document.activeElement!, s = document.querySelector('.docs-journey__scroller')!;
        if (!s.contains(a)) return null;
        const r = a.getBoundingClientRect(), o = s.getBoundingClientRect();
        return r.left >= o.left - 1 && r.right <= o.right + 1;
      });
      if (inside === null) break;
      seen++;
      expect(inside, `link ${i + 1}`).toBe(true);
    }
    expect(seen).toBe(5);
  });

  test('where every screen fits, the buttons are hidden but keep their place', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/patterns/addresses.html');
    await expect(page.locator('.docs-journey__nav')).toHaveClass(/docs-journey__nav--fits/);
    await expect(page.getByRole('button', { name: 'Next screen' })).toBeHidden();
  });
});

test('axe finds nothing on the index with a filter on, and on a pattern page with its screens in, at 1440 and 390', async ({ page, browserName }, info) => {
  test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'axe runs once, in Chromium, at both widths');
  test.setTimeout(120_000);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [INDEX, '/patterns/take-a-payment.html', '/patterns/sign-in.html']) {
      await page.goto(path);
      if (path === INDEX) {
        await page.getByLabel('Filter by name').fill('a');
        await openFilters(page);
        await chip(page, 'button').click();
      } else await loadAllPreviews(page);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => `${width}px ${path} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    }
  }
});

for (const path of [INDEX, '/patterns/take-a-payment.html']) {
  test(`${path} does not move as its scripts and screens arrive late, on a phone (CLS 0)`, async ({ browser, browserName }) => {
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
  test('the index lists every pattern, and a pattern page lists its steps as links, with no screens or buttons', async ({ page }) => {
    await page.goto(INDEX);
    await expect(cards(page)).toHaveCount(13);
    await expect(page.locator('.docs-filters')).toBeHidden();
    await page.goto('/patterns/take-a-payment.html');
    await expect(page.locator('.docs-journey__link:visible')).toHaveCount(5);
    await expect(page.locator('.docs-journey__screen:visible')).toHaveCount(0);
    await expect(page.locator('.docs-journey__nav')).toBeHidden();
  });
});
