// GGDS Parts on a website whose theme is not GGDS's. packages/wordpress/test/parts-tests.mjs sets each website up.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
// @ts-expect-error: plain JavaScript module
import * as parts from '../../docs/parts.mjs';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const PAGE = '/services/apply-for-a-licence/';

/** axe on GGDS's parts alone: the rest of the page is the other theme's. */
const faults = async (page: Page, parts: string[]) => {
  let axe = new AxeBuilder({ page }).withTags(TAGS);
  for (const part of parts) axe = axe.include(part);
  return (await axe.analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
};
const style = (page: Page, selector: string, ...names: string[]) => page.locator(selector).first().evaluate((el, names) => names.map((n) => getComputedStyle(el).getPropertyValue(n)), names);
const shape = (page: Page, selector: string) => page.locator(selector).first().evaluate((root) =>
  [root, ...root.querySelectorAll('*')].map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`));
// Not through the form: WordPress moves the focus in it while the test types.
const logIn = async (page: Page) => {
  await page.goto('/wp-login.php');
  const base = new URL(page.url()).origin;
  const res = await page.request.post(`${base}/wp-login.php`, { form: { log: 'admin', pwd: 'admin-password-not-secret', 'wp-submit': 'Log In', testcookie: '1', redirect_to: `${base}/wp-admin/` } });
  expect(res.url()).toContain('/wp-admin/');
};

test('Settings > GGDS keeps the details @settings', async ({ page }) => {
  await logIn(page);
  await page.goto('/wp-admin/options-general.php?page=ggds-parts');
  const [choose, remove] = ['Choose a logo', 'Remove the logo'].map((name) => page.getByRole('button', { name }));
  await expect(choose!).toBeVisible();
  await expect(remove!).toBeHidden();
  await choose!.click();
  await page.getByRole('tab', { name: 'Media Library' }).click();
  await page.getByRole('checkbox', { name: 'Example logo' }).click();
  await page.locator('.media-button-select').click();
  await expect(page.getByAltText('The logo you chose')).toBeVisible();
  await remove!.click();
  await expect(page.getByAltText('The logo you chose')).toBeHidden();
  for (const [label, value] of Object.entries({ 'Short name': 'EA', 'Initials for the badge': 'EA', 'Official address': 'example.gov.gh', 'Register of official websites': '/register/',
    'Footer: what you do': 'We help people.', 'Footer: address': 'Example Road, Accra', 'Footer: email': 'info@example.gov.gh', 'Footer: phone': '030 000 0000', 'Footer: contact page': '/contact-us/', X: 'https://x.com/example' })) {
    await page.getByLabel(label, { exact: true }).fill(value);
  }
  await page.getByLabel('Facebook', { exact: true }).fill('http://not-secure.example.com');
  await page.getByLabel('Institution theme').selectOption('nca');
  await page.getByLabel('Your website\'s base text size').selectOption('10');
  expect(await faults(page, ['.wrap'])).toEqual([]);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Short name')).toHaveValue('EA');
  await expect(page.getByLabel('Facebook', { exact: true })).toHaveValue('');
});

test('the shortcodes show the documentation\'s markup, with the website\'s details @builder', async ({ browser }) => {
  const served = await browser.newContext({ javaScriptEnabled: false });
  const page = await served.newPage();
  await page.goto(PAGE);
  const nav = [{ label: 'Services', href: '/services/' }, { label: 'News', href: '/news/' }, { label: 'About us', href: '/about-us/' }];
  const docs = {
    '.ggds-header': parts.header({ name: 'Example Agency', logo: parts.mark({ initials: 'EA' }), nav, current: '/services/', search: '/?s=' }),
    '.ggds-banner': parts.banner({ unofficial: true, shortName: 'EA', host: 'example.gov.gh', registerHref: '/register/' }),
    '.ggds-tab-bar': parts.tabBar([{ label: 'Home', href: '/', icon: 'home' }, ...nav.map((n, i) => ({ ...n, icon: ['services', 'building', 'help'][i] })), { label: 'Search', href: '/?s=', icon: 'search' }]),
  };
  const reference = await browser.newPage();
  for (const [selector, html] of Object.entries(docs)) {
    await reference.setContent(html);
    expect(await shape(page, selector), selector).toEqual(await shape(reference, selector));
  }
  await reference.close();
  await expect(page.locator('.ggds-header__link[aria-current="page"]')).toHaveText('Services');
  await expect(page.locator('.ggds-breadcrumbs__item')).toHaveText(['Home', 'Services']);
  await expect(page.locator('.ggds-footer')).toContainText('Example Road, Accra');
  await expect(page.locator('.ggds-footer__social a')).toHaveText(['X']);
  // This page's day, though the template went through a list of news before it.
  await expect(page.locator('.ggds-page-meta')).toHaveText('Page last reviewed: 3 March 2026');
  await expect(page.locator('meta[name="dcterms.modified"]')).toHaveAttribute('content', '2026-03-03');
  await expect(page.locator('main p > .ggds-icon')).toHaveCount(1);
  await expect(page.getByText('Not GGDS')).toHaveCount(0);
  await served.close();
});

test('the parts are GGDS\'s size and colours, whatever the builder\'s styles, and the page keeps its own @builder', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('link[href*="/ggds-parts/assets/ggds-embed-10px.min.css"]')).toHaveCount(1);
  await expect(page.locator('link[href*="/ggds-parts/assets/themes/nca.css"]')).toHaveCount(1);
  expect(await style(page, 'html', 'font-size')).toEqual(['10px']);
  const [size, slant, spacing] = await style(page, '.ggds-footer', 'font-size', 'font-style', 'letter-spacing');
  expect(parseFloat(size!)).toBeGreaterThanOrEqual(16);
  expect([slant, spacing]).toEqual(['normal', 'normal']);
  for (const link of ['.ggds-footer__list a', '.ggds-breadcrumbs__link', '.ggds-header__link']) {
    expect(['rgb(170, 0, 0)', 'rgb(0, 90, 0)'], link).not.toContain((await style(page, link, 'color'))[0]);
  }
  expect(await style(page, 'main h1', 'color', 'font-size')).toEqual(['rgb(170, 0, 0)', '30px']);
  expect(await style(page, 'main a[href="/fees/"]', 'color')).toEqual(['rgb(0, 90, 0)']);
  expect(await faults(page, ['.ggds-banner', '.ggds-header', '.ggds-breadcrumbs', '.ggds-footer'])).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  // The plugin itself adds nothing inline, so it runs under a strict policy where the builder does.
  expect(await page.locator('script[id^="ggds"]:not([src]), style[id^="ggds"], [class*="ggds-"][style]').count()).toBe(0);
});

test('the menu works on a phone, and the tab bar never covers the footer @builder', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await page.goto(PAGE);
  const button = page.locator('.ggds-header__menu-button');
  await button.click();
  await expect(page.locator('.ggds-header__nav')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.ggds-header__nav')).toBeHidden();
  const gap = await page.evaluate(() => {
    scrollTo(0, document.documentElement.scrollHeight);
    return document.querySelector('.ggds-tab-bar')!.getBoundingClientRect().top - document.querySelector('.ggds-footer__bar')!.getBoundingClientRect().bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(0);
});

test('a part the builder adds later starts working by itself @builder', async ({ page }) => {
  await page.goto(PAGE);
  await page.locator('#more').click();
  await page.locator('#later-text').fill('Hello');
  await expect(page.locator('#added .ggds-character-count__status')).toHaveText('You have 495 characters remaining');
  await expect(page.locator('#added .ggds-character-count__status')).toHaveCount(1);
});

test('the blocks in a block theme: full width, no gaps, GGDS\'s own size @blocks', async ({ page }) => {
  await page.goto('/services/made-with-blocks/');
  await expect(page.locator('.ggds-banner')).toHaveCount(1);
  await expect(page.locator('.ggds-breadcrumbs__item')).toHaveText(['Home', 'Services']);
  await expect(page.locator('.ggds-page-meta')).toContainText('Page last reviewed: ');
  const box = (s: string) => page.locator(s).evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: document.documentElement.clientWidth - r.right, top: r.top + scrollY, bottom: r.bottom + scrollY }; });
  for (const part of ['.ggds-banner', '.ggds-header', '.ggds-footer']) {
    const { left, right } = await box(part);
    expect([Math.round(left), Math.round(right)], part).toEqual([0, 0]);
  }
  expect(Math.round((await box('.ggds-banner')).top)).toBe(0);
  expect(Math.round((await box('.ggds-header')).top - (await box('.ggds-banner')).bottom)).toBe(0);
  expect(await faults(page, ['.ggds-banner', '.ggds-header', '.ggds-breadcrumbs', '.ggds-footer'])).toEqual([]);
});

test('the blocks in the editor show what visitors see @blocks', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the editor, on a computer');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await logIn(page);
  await page.goto('/services/made-with-blocks/');
  const id = (await page.locator('body').getAttribute('class'))!.match(/page-id-(\d+)/)![1];
  await page.goto(`/wp-admin/post.php?post=${id}&action=edit`);
  const canvas = page.frameLocator('iframe[name="editor-canvas"]');
  await expect(canvas.locator('.ggds-breadcrumbs')).toBeVisible({ timeout: 30_000 });
  await expect(canvas.locator('.ggds-page-meta')).toContainText('Page last reviewed: ');
  const names = await page.evaluate(() => (window as any).wp.blocks.getBlockTypes().filter((b: any) => b.name.startsWith('ggds/')).map((b: any) => b.title).sort());
  expect(names).toEqual(['GGDS banner', 'GGDS breadcrumbs', 'GGDS footer', 'GGDS header', 'GGDS page last reviewed', 'GGDS tab bar']);
  expect(await page.evaluate(() => (window as any).wp.data.select('core/block-editor').getBlocks().every((b: any) => b.isValid))).toBe(true);
  expect(errors).toEqual([]);
});

test('moved to the GGDS theme: the details are there, and nothing shows twice @ggds', async ({ page }) => {
  await page.goto('/services/made-with-blocks/');
  for (const part of ['.ggds-banner', '.ggds-header', '.ggds-footer', '.ggds-tab-bar', '.ggds-breadcrumbs', '.ggds-page-meta']) await expect(page.locator(part), part).toHaveCount(1);
  await expect(page.locator('.ggds-footer')).toContainText('Example Road, Accra');
  // The menus too, each in its own place.
  await expect(page.locator('.ggds-header__link')).toHaveText(['Services', 'News', 'About us']);
  await expect(page.locator('.ggds-footer__bar a')).toHaveText(['Accessibility', 'Contact us']);
  await expect(page.locator('link[href*="/assets/themes/nca.css"]')).toHaveCount(1);
  await expect(page.locator('meta[name="dcterms.modified"]')).toHaveCount(1);
  await expect(page.locator('[href*="/ggds-parts/"], [src*="/ggds-parts/"]')).toHaveCount(0);
});
