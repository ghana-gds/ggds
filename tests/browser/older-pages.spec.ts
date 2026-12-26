// Websites whose HTML was written for GGDS 0.6 and that update only its stylesheet and script. The markup below is
// 0.6.2's own, for the parts whose HTML has changed since. Each must keep working and still look like GGDS.
import { expect, test, type Page } from '@playwright/test';

const icon = (name: string, paths: string) => `<svg class="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
const SEARCH = '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>';
const HTML = `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>A page written for GGDS 0.6</title>
  <link rel="stylesheet" href="/assets/ggds.css">
  <script type="module" src="/assets/js/auto.js"></script>
</head>
<body>
<header class="ggds-header">
  <div class="ggds-container ggds-header__inner">
    <a class="ggds-header__identity" href="/">
      <span class="ggds-header__monogram" aria-hidden="true">EA</span>
      <span class="ggds-header__text">
        <span class="ggds-header__name">Example Agency</span>
        <span class="ggds-header__country">Republic of Ghana</span>
        <span class="ggds-visually-hidden"> – home</span>
      </span>
    </a>
    <nav class="ggds-header__nav" id="ggds-header-nav" aria-label="Main">
      <ul class="ggds-header__list">
        <li><a class="ggds-header__link" href="/services/" aria-current="page">Services</a></li>
        <li><a class="ggds-header__link" href="/about/">About &amp; contact</a></li>
      </ul>
    </nav>
    <a class="ggds-header__search" href="/search/">${icon('ggds-header__icon', SEARCH)}<span class="ggds-header__search-label">Search</span></a>
    <button type="button" class="ggds-header__menu-button" aria-controls="ggds-header-nav" aria-expanded="false" hidden>${icon('ggds-header__icon ggds-header__icon--menu', '<path d="M4 6h16M4 12h16M4 18h16"/>')}${icon('ggds-header__icon ggds-header__icon--close', '<path d="M6 6l12 12M18 6 6 18"/>')}<span class="ggds-visually-hidden">Menu</span></button>
  </div>
</header>
<main id="main" class="ggds-container">
  <section class="ggds-hero ggds-hero--hub" aria-labelledby="hero-title">
    <div class="ggds-hero__inner">
      <div class="ggds-hero__body">
        <h1 class="ggds-hero__title" id="hero-title">What do you need today?</h1>
        <form class="ggds-hero__search" action="/search/" method="get" role="search">
          <label class="ggds-visually-hidden" for="hero-q">What do you need today?</label>
          <input class="ggds-hero__input" id="hero-q" name="q" type="search" placeholder="e.g. renew a licence">
          <button class="ggds-hero__button" type="submit">${icon('ggds-hero__button-icon', SEARCH)}<span class="ggds-hero__button-label">Search</span></button>
        </form>
      </div>
    </div>
  </section>
  <nav class="ggds-pagination" aria-label="Pages of results">
    <ul class="ggds-pagination__list">
      <li><a class="ggds-pagination__link" href="?page=2" rel="prev">Previous<span class="ggds-visually-hidden"> page</span></a></li>
      <li><a class="ggds-pagination__link" href="?page=2" aria-label="Page 2">2</a></li>
      <li><a class="ggds-pagination__link" href="?page=3" aria-label="Page 3" aria-current="page">3</a></li>
      <li class="ggds-pagination__ellipsis" aria-hidden="true">…</li>
      <li><a class="ggds-pagination__link" href="?page=12" aria-label="Page 12">12</a></li>
      <li><a class="ggds-pagination__link" href="?page=4" rel="next">Next<span class="ggds-visually-hidden"> page</span></a></li>
    </ul>
  </nav>
  <div class="ggds-field ggds-field--error ggds-password-input" data-ggds-module="password-input">
    <label class="ggds-label" for="new-password">Create a password</label>
    <p class="ggds-error-message" id="new-password-error"><span class="ggds-visually-hidden">Error:</span> Your password must have at least 8 characters</p>
    <div class="ggds-password-input__wrapper">
      <input class="ggds-input ggds-password-input__input" id="new-password" type="password" autocomplete="new-password" aria-describedby="new-password-error" aria-invalid="true">
      <button class="ggds-button ggds-button--secondary ggds-password-input__toggle" type="button" aria-controls="new-password" aria-label="Show password" hidden>Show</button>
    </div>
  </div>
</main>
</body>
</html>`;

const open = async (page: Page, width: number) => {
  await page.route('**/written-for-0.6.html', (route) => route.fulfill({ contentType: 'text/html', body: HTML }));
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/written-for-0.6.html');
  await expect(page.locator('html')).toHaveClass(/ggds-js-enabled/);
};

/** The middle of what is drawn: a link's words, or an icon. */
const middle = async (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => {
  const range = document.createRange();
  range.selectNodeContents(el);
  const box = el instanceof SVGElement ? el.getBoundingClientRect() : range.getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, width: box.width };
});

test.describe('pages written for GGDS 0.6', () => {
  test('the header keeps its sections in line with the name', async ({ page }) => {
    await open(page, 1440);
    const [name, section, search] = await Promise.all(['.ggds-header__name', '.ggds-header__link', '.ggds-header__search svg'].map((s) => middle(page, s)));
    expect(Math.abs(section!.y - name!.y), 'sections').toBeLessThanOrEqual(2);
    expect(Math.abs(search!.y - name!.y), 'search').toBeLessThanOrEqual(2);
  });

  test('on a phone the menu icon fills its button like the search icon, and the menu opens', async ({ page }) => {
    await open(page, 390);
    const button = page.getByRole('button', { name: 'Menu' });
    const box = (await button.boundingBox())!;
    const [menu, search] = await Promise.all(['.ggds-header__icon--menu', '.ggds-header__search svg'].map((s) => middle(page, s)));
    expect(menu!.width).toBe(search!.width);
    expect(Math.abs(menu!.x - (box.x + box.width / 2)), 'across').toBeLessThanOrEqual(1);
    expect(Math.abs(menu!.y - (box.y + box.height / 2)), 'down').toBeLessThanOrEqual(1);
    await button.click();
    await expect(page.getByRole('link', { name: 'About & contact' })).toBeVisible();
  });

  test('the hero search is one box, with a button in the main colour', async ({ page }) => {
    for (const width of [390, 1280]) {
      await open(page, width);
      const form = (await page.locator('.ggds-hero__search').boundingBox())!;
      const button = page.locator('.ggds-hero__button');
      expect(form.height, `${width}px`).toBe(56);
      expect((await button.boundingBox())!.height, `${width}px`).toBeGreaterThanOrEqual(54);
      const main = await page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement('i'));
        probe.style.background = 'var(--ggds-color-action-primary-bg)';
        const colour = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return colour;
      });
      await expect(button, `${width}px`).toHaveCSS('background-color', main);
      await expect(button, `${width}px`).toHaveText('Search');
    }
  });

  test('on a phone the pagination still shows its pages', async ({ page }) => {
    await open(page, 390);
    const pages = page.getByRole('navigation', { name: 'Pages of results' });
    for (const name of ['Previous page', 'Page 2', 'Page 3', 'Page 12', 'Next page']) await expect(pages.getByRole('link', { name, exact: true })).toBeVisible();
  });

  test('a password with an error has one border', async ({ page }) => {
    await open(page, 390);
    const field = page.getByLabel('Create a password');
    await expect(field).toHaveCSS('border-top-width', '0px');
    await expect(field).toHaveCSS('box-shadow', 'none');
    await expect(page.locator('.ggds-password-input__wrapper')).not.toHaveCSS('border-top-width', '0px');
  });
});
