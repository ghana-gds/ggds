// The fidelity pass (DESIGN-FIDELITY.md, 21 December 2026) in a real browser: links without underlines at rest,
// the documentation frame's header, footer, scheme switch, page end and Top button, the component page and the
// homepage. Written from the design, against the built site, so before the pass many of these fail on purpose.
import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';

const REAL_ARMS = readFileSync(new URL('../../packages/icons/marks/ghana-arms.svg', import.meta.url), 'utf8');

const DESKTOP = { width: 1280, height: 900 };
const PAGE_PATHS = ['/index.html', '/components/button.html', '/get-started.html'];

const stored = (page: Page, key: string) => page.evaluate((name) => localStorage.getItem(name), key);

/** The first link in running text: a prose link if the page has one, else the first link in a paragraph. */
const firstProseLink = async (page: Page): Promise<Locator> => {
  const prose = page.locator('main .ggds-prose a').first();
  return (await prose.count()) ? prose : page.locator('main p a').first();
};

test('links have no underline at rest', async ({ page }) => {
  for (const path of PAGE_PATHS) {
    await page.goto(path);
    const underlined = await page.evaluate(() => {
      const visible = (el: Element) => {
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility !== 'visible') return false;
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.height > 0;
      };
      return [...document.querySelectorAll('main a, .ggds-footer a')]
        .filter((a) => visible(a) && !a.closest('.ggds-error-summary, .ggds-button'))
        .filter((a) => getComputedStyle(a).textDecorationLine !== 'none')
        .map((a) => `${a.getAttribute('href')}: ${getComputedStyle(a).textDecorationLine}`);
    });
    expect(underlined, path).toEqual([]);
  }
});

test('a prose link is underlined on hover', async ({ page }) => {
  for (const path of PAGE_PATHS) {
    await page.goto(path);
    const link = await firstProseLink(page);
    await expect(link, path).toBeVisible();
    await link.hover();
    await expect(link, path).toHaveCSS('text-decoration-line', 'underline');
  }
});

test('a link is underlined on keyboard focus', async ({ page }) => {
  for (const path of PAGE_PATHS) {
    await page.goto(path);
    const link = await firstProseLink(page);
    // A button just before the link, so one Tab lands on it with the keyboard (and :focus-visible).
    await link.evaluate((el) => {
      const before = document.createElement('button');
      before.type = 'button';
      before.id = 'focus-before';
      before.textContent = 'before';
      el.before(before);
    });
    await page.locator('#focus-before').focus();
    await page.keyboard.press('Tab');
    await expect(link, path).toBeFocused();
    await expect(link, path).toHaveCSS('text-decoration-line', 'underline');
    await page.evaluate(() => document.getElementById('focus-before')?.remove());
  }
});

test('the docs header has no mark', async ({ page }) => {
  await page.goto('/index.html');
  // The site's own header; the homepage's institution preview is a real institution header and keeps its mark.
  await expect(page.locator('body > header.ggds-header .ggds-header__mark, body > .ggds-header .ggds-header__mark')).toHaveCount(0);
  await expect(page.locator('body > header.ggds-header, body > .ggds-header')).toHaveCount(1);
  await expect(page.locator('.ggds-header__monogram')).toHaveCount(0);
});

test('the footer bar starts where the footer columns start', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/index.html');
  const contentLeft = (selector: string) => page.locator(selector).first()
    .evaluate((el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingInlineStart));
  expect(Math.abs(await contentLeft('.ggds-footer__bar') - await contentLeft('.ggds-footer__main'))).toBeLessThanOrEqual(1);
});

test('the real coat of arms loads for the banner and the footer', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/index.html');
  const urls = await page.evaluate(() => {
    const url = (value: string) => value.match(/url\(["']?([^"')]+)["']?\)/)?.[1] ?? '';
    const banner = getComputedStyle(document.querySelector('.ggds-banner__mark')!).backgroundImage;
    const bar = document.querySelector('.ggds-footer__bar')!;
    return { banner: url(banner), footer: url(getComputedStyle(bar, '::before').backgroundImage) };
  });
  for (const [where, address] of Object.entries(urls)) {
    expect(address, where).toContain('ghana-arms-mark.svg');
    const loaded = await page.evaluate(async (u) => {
      const response = await fetch(u);
      return { ok: response.ok, text: await response.text() };
    }, address);
    expect(loaded.ok, where).toBe(true);
    // The real artwork, copied byte for byte: never a redrawn or rounded version.
    expect(loaded.text === REAL_ARMS, `${where}: the served mark is not the real coat of arms`).toBe(true);
  }
});

test('the footer is the navy footer, with the seal and four plain sections', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/index.html');
  const footer = page.locator('.ggds-footer');
  await expect(footer).toHaveCSS('background-color', 'rgb(0, 51, 77)');
  // The watermark is the header's own coat of arms, greyed and faded: never a cut-out or redrawn copy.
  const seal = await footer.evaluate((el) => {
    const style = getComputedStyle(el, '::before') as unknown as Record<string, string>;
    return { image: style.backgroundImage, mask: style.maskImage || style.webkitMaskImage || 'none', filter: style.filter };
  });
  expect(seal.image).toContain('ghana-arms-mark.svg');
  expect(seal.mask).toBe('none');
  expect(seal.filter).toBe('grayscale(1)');
  // Whole: the star at the top and the motto at the bottom stay inside the footer.
  const box = await footer.evaluate((el) => {
    const f = el.getBoundingClientRect();
    const s = getComputedStyle(el, '::before');
    const top = parseFloat(s.top);
    return { top, bottom: top + parseFloat(s.height), height: f.height };
  });
  expect(box.top).toBeGreaterThanOrEqual(0);
  expect(box.bottom).toBeLessThanOrEqual(box.height);
  await expect(page.locator('.ggds-footer__heading')).toHaveText(['Get started', 'Build', 'Standards', 'About']);
  await expect(footer.locator('fieldset')).toHaveCount(0);
  await expect(footer.locator('input[type=radio]')).toHaveCount(0);
  // The same navy in the dark scheme.
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(footer).toHaveCSS('background-color', 'rgb(0, 51, 77)');
});

test('the scheme switch follows the device, then fixes a scheme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* storage blocked */ } });
  await page.goto('/index.html');
  const button = page.locator('.docs-scheme');
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(button).toHaveAccessibleName('Dark mode');

  await button.click();
  await expect(page.locator('html')).toHaveAttribute('data-ggds-scheme', 'dark');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => stored(page, 'ggds-docs-scheme')).toBe('dark');

  await button.click();
  await expect(page.locator('html')).toHaveAttribute('data-ggds-scheme', 'auto');
  await expect.poll(() => stored(page, 'ggds-docs-scheme')).toBe(null);

  // On a device that is dark, the page starts dark, and one click fixes the light scheme.
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await expect(page.locator('html')).toHaveAttribute('data-ggds-scheme', 'light');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => stored(page, 'ggds-docs-scheme')).toBe('light');
});

test('the side navigation and contents list are quiet: no underline on hover, no box or bar on the current page', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/components/button.html');
  const current = page.locator('.docs-sidenav a[aria-current="page"]');
  await expect(current).toHaveCSS('box-shadow', 'none');
  await expect(current).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(current).toHaveCSS('font-weight', '600');
  const other = page.locator('.docs-sidenav a:not([aria-current])').first();
  await other.hover();
  await expect(other).toHaveCSS('text-decoration-line', 'none');
  await expect(other).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const section = page.locator('.docs-contents__list a').nth(1);
  await section.hover();
  await expect(section).toHaveCSS('text-decoration-line', 'none');
});

test('the examples follow the scheme the page shows', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/components/button.html');
  const frame = page.locator('main iframe').first();
  await frame.scrollIntoViewIfNeeded();
  const frameScheme = () => frame.evaluate((el: HTMLIFrameElement) => el.contentDocument?.documentElement.getAttribute('data-ggds-scheme'));
  await expect.poll(frameScheme).toBe('auto');
  await page.locator('.docs-scheme').click();
  await expect.poll(frameScheme).toBe('dark');
  await page.locator('.docs-scheme').click();
  await expect.poll(frameScheme).toBe('auto');
});

test('docs pages no longer follow the homepage institution choice', async ({ page }) => {
  // Stored once, from another page: an init script would run in every example iframe too and store it again.
  await page.goto('/index.html');
  await page.evaluate(() => localStorage.setItem('ggds-docs-theme', 'dpc'));
  await page.goto('/components/button.html');
  expect(await page.locator('html').evaluate((el) => el.hasAttribute('data-ggds-theme'))).toBe(false);
  await expect.poll(() => stored(page, 'ggds-docs-theme')).toBe(null);
});

test('the homepage institution chooser themes only its preview', async ({ page }) => {
  await page.goto('/index.html');
  const select = page.getByLabel('Institution', { exact: true });
  await expect(select).toBeVisible();
  const chosen = await select.locator('option').nth(1).getAttribute('value');
  await select.selectOption({ index: 1 });
  await expect(page.locator('main [data-ggds-theme]').first()).toHaveAttribute('data-ggds-theme', chosen!);
  await expect(page.locator('main .ggds-header--institution').first()).toBeVisible();
  expect(await page.locator('html').evaluate((el) => el.hasAttribute('data-ggds-theme'))).toBe(false);
  await expect.poll(() => stored(page, 'ggds-docs-theme')).toBe(null);
});

test('the page end lines up with the article and reports issues on GitHub', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  for (const path of ['/components/button.html', '/get-started.html']) {
    await page.goto(path);
    await expect(page.locator('.ggds-main .docs-end')).toHaveCount(1);
    // The article's left edge is where its h1 starts (its parent may be the padded container).
    const columnLeft = await page.locator('main h1').first().evaluate((el) => el.getBoundingClientRect().left);
    const endLeft = await page.locator('.docs-end').evaluate((el) => el.getBoundingClientRect().left);
    expect(Math.abs(endLeft - columnLeft), path).toBeLessThanOrEqual(1);
    await expect(page.locator('.docs-end').getByRole('link', { name: /Report it on GitHub/ }), path)
      .toHaveAttribute('href', /\/issues\/new/);
    await expect(page.locator('.docs-top')).toHaveCount(0);
    await expect(page.locator('.docs-feedback')).toHaveCount(0);
  }
});

test('the Top button appears after scrolling, and returns to the top with focus on the main content', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/components/button.html');
  const top = page.locator('.docs-totop');
  await expect(top).toBeHidden();
  await expect(top).toHaveCSS('visibility', 'hidden');
  // Hidden means not focusable, not just unseen.
  expect(await top.evaluate((el) => { (el as HTMLElement).focus(); return document.activeElement === el; })).toBe(false);
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 2.5));
  await expect(top).toBeVisible();
  await expect(top).toHaveAccessibleName(/top/i);
  await top.click();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBe(0);
  await expect(page.locator('#main')).toBeFocused();
});

test('the Top button works with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize(DESKTOP);
  await page.goto('/components/button.html');
  const top = page.locator('.docs-totop');
  await expect(top).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 2.5));
  await expect(top).toBeVisible();
  await top.click();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBe(0);
  await expect(page.locator('#main')).toBeFocused();
});

test('the component page is one card per example, with its code always visible', async ({ page }) => {
  await page.goto('/components/button.html');
  await expect(page.locator('.ggds-breadcrumbs')).toHaveCount(0);
  await expect(page.locator('.docs-sidenav').getByRole('link', { name: 'All components' })).toHaveCount(0);

  const examples = page.locator('.docs-example');
  const count = await examples.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const card = examples.nth(i).locator('.docs-example__card');
    await expect(card).toHaveCount(1);
    const frame = card.locator('iframe');
    await expect(frame).toHaveCount(1);
    await expect(frame).toHaveAttribute('title', /^Example:/);
    const bar = card.locator('.docs-example__bar');
    await expect(bar.getByRole('link', { name: /^Open/ })).toBeVisible();
    await expect(bar.getByRole('button', { name: /^Copy/ })).toHaveCount(1);
    // HTML, and its JSX version where it converts: one of them shows at a time.
    const code = card.locator('pre.docs-code:not([hidden])');
    await expect(code).toHaveCount(1);
    await expect(code).toBeVisible();
    expect(await code.evaluate((el) => Boolean(el.closest('details')))).toBe(false);
  }
  const titles = await page.locator('.docs-example__title').allTextContents();
  expect(titles.filter((title) => title.trim().startsWith('Example:'))).toEqual([]);
});

test('the homepage hero search is a primary button and its section links are links', async ({ page }) => {
  await page.goto('/index.html');
  const submit = page.locator('.ggds-hero form.ggds-search button[type="submit"]');
  await expect(submit).toHaveCount(1);
  const classes = (await submit.getAttribute('class')) ?? '';
  expect(classes).toContain('ggds-button');
  expect(classes).not.toContain('ggds-button--neutral');
  expect(classes).not.toContain('ggds-button--secondary');
  const clauses = page.getByRole('link', { name: /See all 81 clauses/ });
  await expect(clauses).toBeVisible();
  expect((await clauses.getAttribute('class')) ?? '').not.toContain('ggds-button');
  await expect(page.locator('.docs-showcase__kind')).toHaveCount(0);
  await expect(page.locator('[aria-label="GGDS in numbers"]')).toHaveCount(0);
});

test('no sideways scrolling at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of PAGE_PATHS) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
});
