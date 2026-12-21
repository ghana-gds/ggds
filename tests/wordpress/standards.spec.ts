// What the GGDS theme does for the Volume III Implementation Standards, on the website packages/wordpress/test/
// security-tests.mjs sets up: pages say when they were last reviewed (B3.5, B3.8), search can be narrowed by type of
// content without JavaScript (B2.5), and the footer links the institution's official social media accounts by name
// (D1.4). Every page here is also checked with axe and a strict Content Security Policy.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'";

/** Serve the page with a strict Content Security Policy; returns what the browser refused. */
async function strict(page: Page) {
  const refused: string[] = [];
  page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) refused.push(m.text()); });
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': CSP } });
  });
  return refused;
}

async function accessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

/** The titles of the results, in alphabetical order. */
const titles = async (page: Page) => (await page.locator('.ggds-wp-list h2').allTextContents()).map((t) => t.trim()).sort();

for (const path of ['/licence-fees/', '/licence-fees-change-in-january/']) {
  test(`${path}: says when it was last reviewed, at the end of the page and in its head`, async ({ page }) => {
    const refused = await strict(page);
    await page.goto(path);
    await expect(page.locator('meta[name="dcterms.modified"]')).toHaveAttribute('content', '2026-03-03');
    const meta = page.locator('main .ggds-page-meta');
    await expect(meta).toHaveText('Page last reviewed: 3 March 2026');
    await expect(meta.locator('time')).toHaveAttribute('datetime', '2026-03-03');
    // After the content: nothing of the page's own comes after it.
    expect(await meta.evaluate((p) => !!(p.previousElementSibling?.matches('.ggds-prose') && !p.nextElementSibling))).toBe(true);
    await accessible(page);
    expect(refused).toEqual([]);
  });
}

test('lists of posts give each date as a <time datetime>', async ({ page }) => {
  await page.goto('/?s=licence');
  const time = page.locator('.ggds-wp-list time').first();
  await expect(time).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}T/);
});

test('search can be narrowed to pages, news or services, without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const refused = await strict(page);
  await page.goto('/?s=licence');
  // The page's own search form: the header's search panel holds a search form too, earlier on the page.
  const form = page.locator('form[role="search"]').filter({ has: page.getByRole('group', { name: 'Look in' }) });
  const lookIn = form.getByRole('group', { name: 'Look in' });
  await expect(lookIn.getByRole('checkbox')).toHaveCount(3);
  await expect(lookIn.locator('label')).toHaveText(['Pages', 'News', 'Services']);
  expect(await titles(page)).toEqual(['Licence fees', 'Licence fees change in January', 'Renew a licence']);

  await lookIn.getByLabel('Pages').check();
  await form.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL(/post_type%5B%5D=page|post_type\[\]=page/);
  await expect(page.locator('.ggds-wp-list h2')).toHaveText(['Licence fees']);
  await expect(page.getByText('1 result')).toBeVisible();
  await expect(page.locator('main')).toContainText('for licence in Pages');
  // The choice is kept, so the next search looks in the same place.
  await expect(form.getByLabel('Pages')).toBeChecked();
  await expect(form.getByLabel('Services')).not.toBeChecked();

  await form.getByLabel('Pages').uncheck();
  await form.getByLabel('Services').check();
  await form.getByLabel('News').check();
  await form.getByRole('button', { name: 'Search' }).click();
  expect(await titles(page)).toEqual(['Licence fees change in January', 'Renew a licence']);
  await expect(page.locator('main')).toContainText('in News and Services');

  // A type that may not be searched is ignored: everything is searched instead.
  await page.goto('/?s=licence&post_type[]=nav_menu_item&post_type[]=attachment&post_type[]=../x');
  expect(await titles(page)).toEqual(['Licence fees', 'Licence fees change in January', 'Renew a licence']);
  await expect(form.getByRole('checkbox', { checked: true })).toHaveCount(0);
  // Nothing found in the type chosen: help says to look everywhere.
  await page.goto('/?s=renew&post_type[]=page');
  await expect(page.locator('main')).toContainText('There are no results for renew in Pages.');
  await expect(page.locator('main')).toContainText('looking everywhere');
  expect(refused).toEqual([]);
  await context.close();
});

test('the search page with its filters is accessible, under a strict policy', async ({ page }) => {
  // axe needs JavaScript, so this is apart from the test above.
  const refused = await strict(page);
  await page.goto('/?s=licence&post_type[]=page');
  await expect(page.getByRole('group', { name: 'Look in' }).getByLabel('Pages')).toBeChecked();
  await accessible(page);
  expect(refused).toEqual([]);
});

test('the footer links the official social media accounts by name, https only', async ({ page }) => {
  const refused = await strict(page);
  await page.goto('/licence-fees/');
  const social = page.locator('.ggds-footer__sections > nav.ggds-footer__section.ggds-footer__social');
  await expect(social).toHaveAttribute('aria-label', 'Follow us');
  await expect(social.locator('> p.ggds-footer__heading')).toHaveText('Follow us');
  const links = social.locator('> ul.ggds-footer__list > li > a');
  // In the theme's order; the YouTube address set without https is left out.
  await expect(links).toHaveText(['Facebook', 'X', 'WhatsApp channel']);
  await expect(links.nth(0)).toHaveAttribute('href', 'https://www.facebook.com/example.agency');
  await expect(links.nth(1)).toHaveAttribute('href', 'https://x.com/exampleagency');
  await expect(links.nth(2)).toHaveAttribute('href', 'https://whatsapp.com/channel/0029Example');
  for (const link of await links.all()) await expect(link).toHaveAttribute('rel', 'me');
  await accessible(page);
  expect(refused).toEqual([]);
});
