// The documentation's search (docs/search.js): the masthead's preview, the search page, letter folding and
// corrections, the status line, Escape, the phone menu, what loads when, without JavaScript, and layout shift.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const field = (page: Page) => page.getByLabel('Search GGDS', { exact: true });
const preview = (page: Page) => page.locator('#docs-preview');
const AXE = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('the masthead search', () => {
  test('nothing of search loads until the field gets focus; then the titles, not the whole text', async ({ page }) => {
    const asked: string[] = [];
    // The documentation's own search files. auto.js loads every component's script, so the Search component's
    // (assets/js/search.js) comes with it until auto.js loads only what a page needs.
    page.on('request', (r) => { if (/\/assets\/search[^/]*\.(js|json)/.test(r.url())) asked.push(r.url().replace(/^.*\/assets\//, '')); });
    await page.goto('/components/button.html');
    await page.waitForLoadState('networkidle');
    expect(asked).toEqual([]);
    await field(page).focus();
    await expect.poll(() => asked).toEqual(['search.js', 'search-titles.json']);
    // A word in a title is answered from the titles alone.
    await field(page).fill('button');
    await expect(preview(page).locator('.docs-results a').first()).toHaveText('Button');
    expect(asked).not.toContain('search-index.json');
  });

  test('typing shows the top results, the status says how many once typing stops, and Escape closes the list', async ({ page }) => {
    await page.goto('/foundations.html');
    await field(page).fill('error summary');
    await expect(preview(page)).toBeVisible();
    await expect(preview(page).locator('.docs-results li')).toHaveCount(5);

    await expect(preview(page).getByRole('link', { name: 'See all results' })).toHaveAttribute('href', /search\.html\?q=error%20summary$/);
    const status = page.locator('.docs-sitesearch [role="status"]');
    await expect(status).toHaveCount(1);
    await expect(status).toHaveText(/^\d+ results\. Press Tab to go through them, or Enter to see them all\.$/);
    // One node, kept: typing more changes its text, it is not made again.
    const node = await status.elementHandle();
    await field(page).pressSequentially(' zzqq');
    await expect(status).toHaveText(/^No page has every word\. These have most of them\. \d+ results\./);
    expect(await node!.evaluate((n) => n.isConnected)).toBe(true);
    await field(page).press('Escape');
    await expect(preview(page)).toBeHidden();
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveValue('error summary zzqq');
  });

  test('Escape on a result puts the cursor back in the field, and the list stays closed', async ({ page }) => {
    await page.goto('/foundations.html');
    await field(page).fill('error summary');
    const first = preview(page).locator('.docs-results a').first();
    await expect(first).toBeVisible();
    await first.focus();
    await page.keyboard.press('Escape');
    await expect(field(page)).toBeFocused();
    await page.waitForTimeout(300);
    await expect(page.locator('#docs-preview')).toBeHidden();
  });

  test('the status line waits until typing stops (half a second)', async ({ page }) => {
    await page.goto('/foundations.html');
    const titles = page.waitForResponse(/search-titles\.json/);
    await field(page).focus();
    await titles;
    await field(page).pressSequentially('card', { delay: 50 });
    const status = page.locator('.docs-sitesearch [role="status"]');
    await page.waitForTimeout(150);
    await expect(status).toHaveText('');
    await expect(status).toHaveText(/results\./);
  });

  test('Tab goes from the field into the results; Tab past the end closes the list', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit, like Safari by default, does not stop on links with Tab');
    await page.goto('/foundations.html');
    await field(page).fill('button');
    await expect(preview(page).locator('.docs-results a').first()).toBeVisible();
    await page.keyboard.press('Tab'); // the Search button
    await page.keyboard.press('Tab');
    await expect(preview(page).locator('.docs-results a').first()).toBeFocused();
    await expect(preview(page)).toBeVisible();
    await page.getByRole('link', { name: 'See all results' }).focus();
    await page.keyboard.press('Tab');
    await expect(preview(page)).toBeHidden();
  });

  test('the list shows at most two results from one page while other pages have results', async ({ page }) => {
    await page.goto('/foundations.html');
    await field(page).fill('accessibility');
    await expect(preview(page).locator('.docs-results li')).toHaveCount(5);
    const pages = await preview(page).locator('.docs-results a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).pathname));
    for (const p of new Set(pages)) expect(pages.filter((x) => x === p).length).toBeLessThanOrEqual(2);
  });

  test('a result link takes people to the section', async ({ page }) => {
    await page.goto('/foundations.html');
    await field(page).fill('button');
    await preview(page).locator('.docs-results a').first().click();
    await expect(page).toHaveURL(/components\/button\.html$/);
    await expect(page.locator('h1')).toHaveText('Button');
  });

  test('Ghanaian letters: Evegbe finds Eʋegbe, and Ga and Gã find the same pages', async ({ page }) => {
    await page.goto('/index.html');
    await field(page).fill('Evegbe');
    await expect(preview(page).locator('.docs-results li').first()).toBeVisible();
    await expect(preview(page).locator('.docs-results mark').first()).toHaveText('Eʋegbe');
    await field(page).fill('Ga');
    await expect(preview(page).locator('.docs-sitesearch__note')).toHaveText(/results\./);
    const ga = await preview(page).locator('.docs-sitesearch__note').textContent();
    await field(page).fill('Gã');
    await expect(preview(page).locator('.docs-sitesearch__note')).toHaveText(ga!);
  });

  test('a misspelt word shows the results for the word it was meant to be', async ({ page }) => {
    await page.goto('/index.html');
    await field(page).fill('buton');
    await expect(preview(page).locator('.docs-sitesearch__note')).toHaveText(/^Nothing found for ‘buton’\. Showing results for ‘button’\. \d+ results?\./);
    await expect(preview(page).locator('.docs-results a').first()).toHaveText('Button');
  });

  test('"mobile mony" is mobile money, and a long question with it still finds Take a payment', async ({ page }) => {
    await page.goto('/index.html');
    await field(page).fill('mobile mony');
    await expect(preview(page).locator('.docs-sitesearch__note')).toHaveText(/^Nothing found for ‘mobile mony’\. Showing results for ‘mobile money’\./);
    await expect(preview(page).locator('.docs-results a[href*="take-a-payment.html"]').first()).toBeVisible();
    await page.goto('/search.html?q=how+to+take+a+mobile+mony+payment');
    await expect(page.locator('#search-status')).toHaveText(/Showing results for ‘how to take a mobile money payment’\./);
    await expect(page.locator('#search-results a[href*="take-a-payment.html"]').first()).toBeVisible();
  });

  test('a load that fails is tried again at the next search', async ({ page }) => {
    let fail = true;
    await page.route('**/search-titles.json', (route) => (fail ? route.abort() : route.continue()));
    await page.goto('/foundations.html');
    await field(page).fill('button');
    await expect(preview(page).locator('.docs-sitesearch__note')).toHaveText(/could not load/);
    fail = false;
    await field(page).fill('button ');
    await expect(preview(page).locator('.docs-results a').first()).toHaveText('Button');
  });

  test('Enter opens the search page with the results', async ({ page }) => {
    await page.goto('/components/button.html');
    await field(page).fill('date input');
    await field(page).press('Enter');
    await expect(page).toHaveURL(/search\.html\?q=date\+input$/);
    await expect(page.locator('#search-results > li > a').first()).toHaveText('Date input');
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('opening the menu hides the list, and the menu is on top', async ({ page }) => {
    await page.goto('/foundations.html');
    await field(page).fill('button');
    await expect(preview(page)).toBeVisible();
    await page.locator('.docs-menu__button').click();
    await expect(preview(page)).toBeHidden();
    const first = page.locator('.docs-nav--phone .docs-nav__link').first();
    const box = (await first.boundingBox())!;
    expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('a')?.textContent, [box.x + box.width / 2, box.y + box.height / 2])).toBe('Get started');
    // Going back to the field closes the menu (focus has left it), and typing shows the list again.
    await field(page).fill('buttons');
    await expect(page.locator('.docs-menu')).not.toHaveAttribute('open', '');
    await expect(preview(page)).toBeVisible();
  });

  test('a tap outside closes the list', async ({ page }) => {
    await page.goto('/foundations.html');
    await field(page).fill('button');
    await expect(preview(page)).toBeVisible();
    await page.mouse.click(5, 835); // below the list, on the page
    await expect(preview(page)).toBeHidden();
  });
});

test.describe('the search page', () => {
  test('it has its own field, not the masthead\'s', async ({ page }) => {
    await page.goto('/search.html');
    await expect(page.locator('#docs-q')).toHaveCount(0);
    await expect(page.getByLabel('Search the GGDS documentation')).toBeVisible();
  });

  test('it loads the whole text, so words deep in a page are found', async ({ page }) => {
    await page.goto('/search.html?q=Evegbe');
    await expect(page.locator('#search-status')).toHaveText(/results? for ‘Evegbe’/);
    await expect(page.locator('#search-results a', { hasText: 'Languages' }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Every page, A to Z' })).toBeVisible();
  });

  test('a correction is said in the status line', async ({ page }) => {
    await page.goto('/search.html?q=tabel');
    await expect(page.locator('#search-status')).toHaveText(/^Nothing found for ‘tabel’\. Showing results for ‘table’\. \d+ results?\.$/);
  });

  test('nothing found says so, and every page is still listed', async ({ page }) => {
    await page.goto('/search.html?q=zzqqxx');
    await expect(page.locator('#search-status')).toHaveText('Nothing found for ‘zzqqxx’. Check the spelling, or try fewer or shorter words.');
    await expect(page.locator('#search-results')).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Results' })).toBeHidden();
    await expect(page.locator('.docs-search__az a').first()).toBeVisible();
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the masthead field opens the search page, which lists every page', async ({ page }) => {
    await page.goto('/components/button.html');
    await field(page).fill('button');
    await field(page).press('Enter');
    await expect(page).toHaveURL(/search\.html\?q=button$/);
    await expect(page.getByRole('heading', { name: 'Every page, A to Z' })).toBeVisible();
    expect(await page.locator('.docs-search__az li').count()).toBeGreaterThan(90);
    await expect(page.locator('.docs-search__az').getByRole('link', { name: 'Button', exact: true })).toBeVisible();
  });
});

test.describe('accessibility with the list open', () => {
  for (const width of [1440, 390]) {
    test(`axe at ${width}`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'axe runs in Chromium');
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto('/components/button.html');
      await field(page).fill('button');
      await expect(preview(page).locator('.docs-results li').first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).withTags(AXE).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      await page.goto('/search.html?q=button');
      await expect(page.locator('#search-results li').first()).toBeVisible();
      const page2 = await new AxeBuilder({ page }).withTags(AXE).analyze();
      expect(page2.violations.map((v) => v.id)).toEqual([]);
    });
  }

  test('the focused result is not hidden under anything (2.4.11)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/foundations.html');
    await field(page).fill('button');
    const link = preview(page).locator('.docs-results a').first();
    await link.focus();
    const box = (await link.boundingBox())!;
    expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('a')?.textContent, [box.x + 4, box.y + box.height / 2])).toBe(await link.textContent());
  });
});

test.describe('layout shift', () => {
  for (const path of ['/search.html?q=button', '/search.html', '/components/button.html']) {
    test(`${path} does not move as its scripts arrive late, on a phone (CLS 0)`, async ({ browser, browserName }) => {
      test.skip(browserName !== 'chromium', 'layout-shift entries are Chromium\'s');
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      await page.route('**/*.{js,json}', async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
      await page.addInitScript(() => {
        (window as unknown as { cls: number }).cls = 0;
        new PerformanceObserver((list) => { for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(path);
      await page.waitForTimeout(4500);
      expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBe(0);
      await context.close();
    });
  }
});
