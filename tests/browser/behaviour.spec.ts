// Progressive enhancement: the menu, the error summary, and everything still usable without JavaScript.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { EXAMPLE_SITES, NO_EXAMPLE_SITES, PAGES } from './pages';

test.describe('header menu on a narrow screen', () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test('opens in place, closes with Escape and returns focus', async ({ page }) => {
    await page.goto('/examples/header/1-default.html');
    const button = page.locator('.ggds-header__menu-button');
    const nav = page.locator('.ggds-header__nav');
    await expect(button).toBeVisible();
    await expect(nav).toBeHidden();
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(nav).toBeVisible();
    await nav.locator('a').first().focus();
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await expect(button).toBeFocused();
  });
});

test('a button with an icon keeps its words and icon centred, on a single line and when they wrap', async ({ page }) => {
  // .ggds-with-icon aligns an icon to the first line of text; on a button it must not pull the label to the top.
  for (const path of ['/examples/icon/3-button.html', '/make-a-website.html']) {
    await page.goto(path);
    const buttons = page.locator('.ggds-button.ggds-with-icon');
    expect(await buttons.count(), path).toBeGreaterThan(0);
    for (const b of await buttons.all()) {
      if (!(await b.isVisible())) continue;
      const box = (await b.boundingBox())!;
      for (const part of await b.locator(':scope > span, :scope > svg').all()) {
        const p = (await part.boundingBox())!;
        const offset = Math.abs(p.y + p.height / 2 - (box.y + box.height / 2));
        expect(offset, `${path}: "${(await b.textContent())?.trim()}"`).toBeLessThanOrEqual(1);
      }
    }
  }
});

test('error summary takes focus on load', async ({ page }) => {
  await page.goto('/examples/error-summary/1-form-with-errors.html');
  await expect(page.locator('[data-ggds-module="error-summary"]')).toBeFocused();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 375, height: 800 } });

  test('navigation is visible and the menu button is not', async ({ page }) => {
    await page.goto('/examples/header/1-default.html');
    await expect(page.locator('.ggds-header__nav a').first()).toBeVisible();
    await expect(page.locator('.ggds-header__menu-button')).toBeHidden();
  });

  test('Search and the sections of the header are links to their own pages', async ({ page }) => {
    for (const name of ['Search', 'Services', 'Guidance', 'About']) {
      await page.goto('/examples/header/3-mega-menu.html');
      await page.getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(name.toLowerCase()));
    }
  });

  test('the language and account menus of the header open, so Sign out always works', async ({ page }) => {
    await page.goto('/examples/header/1-default.html');
    await page.locator('.ggds-header__menu-trigger').click();
    await expect(page.getByRole('link', { name: 'Twi' })).toBeVisible();
    await page.goto('/examples/header/2-signed-in.html');
    await page.locator('.ggds-header__menu-trigger').click();
    await expect(page.getByRole('link', { name: 'Sign out' })).toBeVisible();
  });

  test('no header shows a button that does nothing', async ({ page }) => {
    let headers = 0;
    for (const path of PAGES.filter((p) => /^\/(examples\/(header|page)|starter|showcase)\//.test(p))) {
      await page.goto(path);
      headers += await page.locator('.ggds-header').count();
      expect(await page.locator('.ggds-header button:visible').count(), path).toBe(0);
    }
    expect(headers).toBeGreaterThan(10);
  });

  test('the identification banner opens', async ({ page }) => {
    await page.goto('/examples/banner/1-official.html');
    await page.locator('.ggds-banner__summary').click();
    await expect(page.getByText('A padlock is not proof')).toBeVisible();
  });
});

// Every example (so each component page can say it was checked at 320px), and the main documentation pages.
const NARROW_PATHS = [...PAGES.filter((p) => p.startsWith('/examples/') && !p.includes('/links/')), '/index.html', '/regions.html', '/get-started.html', '/get-started/developers.html', '/get-started/designers.html',
  '/foundations.html', '/colour.html', '/typography.html', '/icons.html', '/themes.html', '/components/index.html', ...PAGES.filter((p) => p.startsWith('/showcase/')), '/components/header.html', ...(EXAMPLE_SITES ? ['/agencies/mocdti.html'] : [])];

// Both checks visit every example, so they grow with the components: they run in groups of pages, side by side, so
// each test stays short in every browser.
const GROUP = 10;
const NARROW_GROUPS = Array.from({ length: Math.ceil(NARROW_PATHS.length / GROUP) }, (_, i) => NARROW_PATHS.slice(i * GROUP, (i + 1) * GROUP));
const groupName = (i: number) => `pages ${i * GROUP + 1} to ${i * GROUP + NARROW_GROUPS[i]!.length}`;

for (const [i, paths] of NARROW_GROUPS.entries()) test(`no horizontal scrolling at 320px (${groupName(i)})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of paths) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

// Phones and Linux have wider fallback fonts than macOS: the same check with a wide font, so a page that only
// just fits on one computer fails here instead of on someone's phone (or in CI). The test font is added with the
// page's Content Security Policy bypassed, for this check only.
for (const [i, paths] of NARROW_GROUPS.entries()) test(`no horizontal scrolling at 320px with a wide font (${groupName(i)})`, async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 800 }, bypassCSP: true });
  const page = await context.newPage();
  for (const path of paths) {
    await page.goto(path);
    await page.addStyleTag({ content: '*{font-family:Verdana,"DejaVu Sans",sans-serif !important}' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${path} with a wide font`).toBeLessThanOrEqual(0);
  }
  await context.close();
});

// The buttons give way to the name, never the other way round: they are icons beside a language or account menu, and
// move to a second row when the longest word still does not fit. Checked with a wide font too, as above.
test('the header keeps every word of the name whole, at every width', async ({ browser }) => {
  const context = await browser.newContext({ bypassCSP: true });
  const page = await context.newPage();
  for (const example of ['1-default', '2-signed-in', '3-mega-menu', '4-institution', '5-service']) {
    await page.goto(`/examples/header/${example}.html`);
    const name = page.locator('.ggds-header__name');
    const names = [await name.innerText(), 'Ministry of Telecommunications'];
    for (const css of ['', '*{font-family:Verdana,"DejaVu Sans",sans-serif !important}']) {
      if (css) await page.addStyleTag({ content: css });
      for (const text of names) {
        await name.evaluate((el, t) => { el.textContent = t; }, text);
        for (const width of [320, 340, 360, 390, 430, 480, 600, 768]) {
          await page.setViewportSize({ width, height: 800 });
          const broken = await name.evaluate((el) => {
            const node = el.firstChild as Text;
            return [...node.data.matchAll(/\S+/g)].filter((word) => {
              const range = document.createRange();
              range.setStart(node, word.index);
              range.setEnd(node, word.index + word[0].length);
              return range.getClientRects().length > 1;
            }).map((word) => word[0]);
          });
          const where = `${example}, "${text}" at ${width}px${css ? ' with a wide font' : ''}`;
          expect(broken, where).toEqual([]);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), where).toBeLessThanOrEqual(0);
        }
      }
    }
  }
  await context.close();
});

test('on a phone the language and account buttons are icons that keep their names', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const [example, name] of [['1-default', 'English'], ['2-signed-in', 'Kwame Asante']] as const) {
    await page.goto(`/examples/header/${example}.html`);
    const buttons = page.locator('.ggds-header__actions').locator('.ggds-header__search, .ggds-header__menu-trigger, .ggds-header__menu-button');
    await expect(buttons).toHaveCount(3);
    for (const button of await buttons.all()) expect(await button.boundingBox()).toMatchObject({ width: 44, height: 44 });
    await expect(page.locator('.ggds-header__menu-trigger')).toHaveAccessibleName(name);
    await expect(page.locator('.ggds-header__menu-button')).toHaveAccessibleName('Menu');
  }
});

test('with text twice as large, the header buttons still hold their icons and the menus stay on the screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const example of ['1-default', '2-signed-in', '4-institution']) {
    await page.goto(`/examples/header/${example}.html`);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    // What each button draws: its glyphs or initials, or the icon drawn after its words.
    const cut = await page.locator('.ggds-header__menu-trigger, .ggds-header__menu-button').evaluateAll((buttons) => buttons.filter((button) => {
      const box = button.getBoundingClientRect();
      const drawn = button.querySelector('.ggds-header__avatar, .ggds-header__menu-glyphs');
      const end = drawn
        ? drawn.getBoundingClientRect().right - box.left
        : parseFloat(getComputedStyle(button).paddingInlineStart) + parseFloat(getComputedStyle(button, '::after').inlineSize);
      return end > box.width + 0.5;
    }).map((button) => button.textContent?.trim()));
    expect(cut, `${example}: buttons too narrow for their icon`).toEqual([]);
    await page.locator('.ggds-header__menu-trigger').click();
    const menu = (await page.locator('.ggds-header__popover').boundingBox())!;
    expect(menu.x, `${example}: menu`).toBeGreaterThanOrEqual(0);
    expect(menu.x + menu.width, `${example}: menu`).toBeLessThanOrEqual(390);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${example}: page`).toBeLessThanOrEqual(390);
  }
});

test('on a phone held sideways the header menus end inside the screen', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 230 });
  for (const [example, button, menu] of [
    ['1-default', '.ggds-header__menu-trigger', '.ggds-header__popover'],
    ['2-signed-in', '.ggds-header__menu-trigger', '.ggds-header__popover'],
    ['3-mega-menu', '.ggds-header__menu-button', '.ggds-header__nav'],
  ] as const) {
    await page.goto(`/examples/header/${example}.html`);
    // A long page, scrolled, so the header is stuck to the top and only the menu itself can scroll.
    await page.evaluate(() => { document.body.style.minHeight = '3000px'; window.scrollTo(0, 400); });
    await page.locator(button).click();
    await expect(page.locator(menu)).toBeVisible();
    const last = page.locator(menu).getByRole('link').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last, example).toBeInViewport({ ratio: 1 });
  }
});

test.describe('header layout, as on the MoCDTI platform', () => {
  test.skip(!EXAMPLE_SITES, NO_EXAMPLE_SITES);

  test('one row from 80rem: name, navigation and Search side by side', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/agencies/mocdti.html');
    await expect(page.locator('.ggds-header__menu-button')).toBeHidden();
    const box = async (s: string) => (await page.locator(s).first().boundingBox())!;
    const [name, nav, search] = [await box('.ggds-header__identity'), await box('.ggds-header__nav'), await box('.ggds-header__search')];
    for (const b of [nav, search]) expect(Math.abs((b.y + b.height / 2) - (name.y + name.height / 2))).toBeLessThan(12);
    expect(nav.x).toBeGreaterThan(name.x + name.width - 1);
  });

  test('a menu button below 80rem', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto('/agencies/nca.html');
    await expect(page.locator('.ggds-header__menu-button')).toBeVisible();
    await expect(page.locator('.ggds-header__nav')).toBeHidden();
  });
});

test('the header row fits inside the page at 1280px and 1440px, even with six sections', async ({ page }) => {
  test.skip(!EXAMPLE_SITES, NO_EXAMPLE_SITES);
  for (const width of [1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ['nca', 'mocdti']) {
      await page.goto(`/agencies/${slug}.html`);
      const inner = (await page.locator('.ggds-header__inner').boundingBox())!;
      const search = (await page.locator('.ggds-header__search').boundingBox())!;
      const name = (await page.locator('.ggds-header__identity').boundingBox())!;
      const nav = (await page.locator('.ggds-header__nav').boundingBox())!;
      expect(search.x + search.width, `${slug} at ${width}px`).toBeLessThanOrEqual(inner.x + inner.width + 1);
      expect(nav.x, `${slug} at ${width}px`).toBeGreaterThan(name.x + name.width);
    }
  }
});

test.describe('documentation features', () => {
  test('search finds pages as you type and keeps the search in the address', async ({ page }) => {
    await page.goto('/search.html');
    await page.getByLabel('Search the GGDS documentation').fill('error summary');
    await expect(page.locator('#search-status')).toContainText('for ‘error summary’');
    await expect(page.locator('#search-results > li > a').first()).toHaveText('Error summary');
    await expect(page).toHaveURL(/\?q=error\+summary/);
    await page.locator('#search-results > li > a').first().click();
    await expect(page.locator('h1')).toHaveText('Error summary');
  });

  test('the icons filter finds icons by meaning, and every icon is listed without JavaScript', async ({ page, browser }) => {
    await page.goto('/icons.html');
    const all = await page.locator('.docs-icons__item').count();
    expect(all).toBeGreaterThanOrEqual(140);
    await page.getByLabel('Find an icon').fill('ghana card');
    await expect(page.locator('.docs-icons__item:visible')).toHaveCount(1);
    await expect(page.locator('.docs-icons__item:visible code')).toHaveText('ghana-card');
    await expect(page.getByRole('status')).toHaveText('1 icon found');
    await expect(page.getByRole('heading', { name: 'Navigation' })).toBeHidden();
    await page.getByLabel('Find an icon').fill('');
    await expect(page.locator('.docs-icons__item:visible')).toHaveCount(all);
    const context = await browser.newContext({ javaScriptEnabled: false });
    const plain = await context.newPage();
    await plain.goto('/icons.html');
    await expect(plain.locator('.docs-icons__filter')).toBeHidden();
    await expect(plain.locator('.docs-icons__item:visible')).toHaveCount(all);
    await context.close();
  });

  test('an icon from the sprite draws the same as one written into the page', async ({ page }) => {
    await page.goto('/icons.html');
    const box = await page.evaluate(() => {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'ggds-icon ggds-icon--xl');
      const use = document.createElementNS(ns, 'use');
      use.setAttribute('href', 'assets/icons/sprite.svg#download');
      svg.append(use);
      document.querySelector('main')!.append(svg);
      return new Promise<{ w: number; stroke: string; width: string }>((done) => setTimeout(() => {
        const b = use.getBBox();
        const cs = getComputedStyle(svg);
        done({ w: b.width, stroke: cs.stroke, width: cs.strokeWidth });
      }, 500));
    });
    expect(box.w).toBeGreaterThan(10);
    expect(box.stroke).not.toBe('none');
    // Icons are drawn at stroke 1.5 on the 24 grid, which renders 2 px at the xl size (32 px).
    expect(box.width).toBe('1.5px');
  });

  test('the tutorial\'s sign-in page shows errors the GGDS way, then signs in', async ({ page }) => {
    await page.goto('/examples/tutorial/sign-in.html');
    const summary = page.locator('.ggds-error-summary');
    await expect(summary).toBeHidden();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(summary).toBeVisible();
    await expect(summary).toBeFocused();
    await expect(page).toHaveTitle('Error: Sign in | Example Agency');
    await expect(summary.getByRole('link')).toHaveText(['Enter your email address', 'Enter your password']);
    await expect(page.getByLabel('Email address')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Email address')).toHaveAccessibleDescription('Error: Enter your email address');
    await summary.getByRole('link', { name: 'Enter your password' }).click();
    await expect(page.getByLabel('Password')).toBeFocused();

    await page.getByLabel('Email address').fill('kofi.example.com');
    await page.getByLabel('Password').fill('a long password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(summary.getByRole('link')).toHaveText(['Enter an email address in the correct format, like name@example.com']);
    await expect(summary).toBeFocused();
    await expect(page.getByLabel('Password')).not.toHaveAttribute('aria-invalid', /.*/);
    await expect(page.locator('.ggds-error-message')).toHaveCount(1);

    await page.getByLabel('Email address').fill('kofi@example.com');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/tutorial\/account\.html$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your account');
  });

  test('the @ggds/react example: errors the GGDS way, and the header menu, all in React', async ({ page }) => {
    await page.goto('/examples/react/index.html');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Apply for a business permit');
    await page.getByRole('button', { name: 'Send application' }).click();
    const summary = page.locator('.ggds-error-summary');
    await expect(summary).toBeFocused();
    await expect(page).toHaveTitle(/^Error: /);
    await expect(summary.getByRole('link')).toHaveText(['Enter your full name', 'Enter your mobile phone number', 'Select the type of business']);
    await expect(page.getByLabel('Full name')).toHaveAccessibleDescription('As shown on your Ghana Card Error: Enter your full name');
    await summary.getByRole('link', { name: 'Select the type of business' }).click();
    await expect(page.getByLabel('Sole proprietor')).toBeFocused();
    await page.getByLabel('Full name').fill('Ama Mensah');
    await page.getByLabel('Mobile phone number').fill('024 123');
    await page.getByLabel('Limited company').check();
    await page.getByRole('button', { name: 'Send application' }).click();
    await expect(summary.getByRole('link')).toHaveText(['Enter a mobile phone number with 10 digits, like 024 123 4567']);
    await expect(summary).toBeFocused();
    await page.getByLabel('Mobile phone number').fill('024 123 4567');
    await page.getByRole('button', { name: 'Send application' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Application sent');

    await page.setViewportSize({ width: 375, height: 800 });
    const menu = page.getByRole('button', { name: 'Menu' });
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('link', { name: 'Laws & regulations' })).toBeHidden();
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('link', { name: 'Laws & regulations' }).focus();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).toBeFocused();

    const search = page.locator('.ggds-header__search');
    await expect(search).toHaveRole('button');
    await search.press('Space');
    await expect(page.locator('.ggds-header__search-panel input')).toBeFocused();
    await expect(page).toHaveURL(/\/examples\/react\/index\.html$/);
    await page.keyboard.press('Escape');
    await expect(search).toHaveAttribute('aria-expanded', 'false');
    await expect(search).toBeFocused();
  });

  test('code switches between HTML and JSX, on every block, and the choice carries to the next page', async ({ page }) => {
    await page.goto('/components/field.html');
    const block = page.locator('.docs-codeblock--switch').first();
    await page.locator('details.docs-example__code').first().evaluate((d) => { (d as HTMLDetailsElement).open = true; });
    const html = block.locator('pre').first();
    const jsx = block.locator('pre').nth(1);
    await expect(html).toBeVisible();
    await expect(jsx).toBeHidden();
    await block.getByRole('button', { name: 'JSX (React)' }).first().click();
    await expect(jsx).toBeVisible();
    await expect(html).toBeHidden();
    await expect(jsx).toContainText('className="ggds-field"');
    await expect(block.locator('.docs-codeblock__bar:visible')).toHaveCount(1);
    await expect(block.locator('.docs-codeblock__bar[data-lang="jsx"]').getByRole('button', { name: 'JSX (React)' })).toBeFocused();
    await expect(block.locator('.docs-codeblock__bar[data-lang="jsx"]').getByRole('button', { name: 'JSX (React)' })).toHaveAttribute('aria-pressed', 'true');
    await page.goto('/components/button.html');
    await page.locator('details.docs-example__code').first().evaluate((d) => { (d as HTMLDetailsElement).open = true; });
    await expect(page.locator('.docs-codeblock--switch pre').nth(1)).toBeVisible();
    await expect(page.locator('.docs-codeblock--switch pre').nth(1)).toContainText('className="ggds-button"');
  });

  test('the showcase: an online service and a booking work by clicking from start to finish', async ({ page }) => {
    await page.goto('/showcase/apply-start.html');
    await page.getByRole('link', { name: 'Start now' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('About your canoe');
    await page.getByLabel('Canoe name').fill('Nyame Adom');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check your answers before you apply');
    await page.getByRole('link', { name: 'Change canoe number' }).click();
    await expect(page.locator(':target')).toHaveAttribute('id', 'number');
    await page.goBack();
    await page.getByLabel(/I confirm my answers are true/).check();
    await page.getByRole('button', { name: /Apply and pay/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Application sent');

    await page.goto('/showcase/book.html');
    await page.getByLabel(/Example Polyclinic/).check();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Choose a time');
    await expect(page.getByLabel(/10:00am/)).toBeDisabled();
    await page.getByLabel(/8:30am/).first().check();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vaccination booked');
  });

  test('"What you can build": pointing at an example scrolls through its page and says what it is built from', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 768, 'hover is for wide screens; phones tap straight through');
    await page.goto('/make-a-website.html');
    const tile = page.locator('.docs-showcase__link').nth(5);
    const img = tile.locator('.docs-showcase__img');
    await expect(img).toHaveCSS('object-position', /^50% 0(%|px)$/);
    await tile.hover();
    await expect(tile.locator('.docs-showcase__peek')).toHaveCSS('opacity', '1');
    await expect.poll(() => img.evaluate((el) => getComputedStyle(el).objectPosition), { timeout: 8000 }).toBe('50% 100%');
    await expect(page.locator('.docs-showcase').first().locator('.docs-showcase__item')).toHaveCount(8);
  });

  test('the agency website starter: forms check answers the GGDS way, and search works', async ({ page }) => {
    await page.goto('/starter/apply.html');
    await page.getByRole('button', { name: 'Continue' }).click();
    const summary = page.locator('.ggds-error-summary');
    await expect(summary).toBeFocused();
    await expect(page).toHaveTitle(/^Error: /);
    await expect(summary.getByRole('link')).toHaveText(['Enter your full name', 'Enter your Ghana Card number', 'Enter your mobile phone number', 'Select the licence you need']);
    await summary.getByRole('link', { name: 'Select the licence you need' }).click();
    await expect(page.getByLabel('Internet service provider')).toBeFocused();
    await page.getByLabel('Full name').fill('Ama Owusu');
    await page.getByLabel('Ghana Card number').fill('GHA-12345');
    await page.getByLabel('Mobile phone number').fill('024 123 4567');
    await page.getByLabel('Courier service').check();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(summary.getByRole('link')).toHaveText(['Enter a Ghana Card number in the right format, like GHA-123456789-0']);
    await expect(page.getByLabel('Ghana Card number')).toHaveAttribute('aria-invalid', 'true');
    await page.getByLabel('Ghana Card number').fill('GHA-123456789-0');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check your answers before you apply');
    await expect(page.locator('[data-answer="name"]')).toHaveText('Ama Owusu');
    await expect(page.locator('[data-answer="licence"]')).toHaveText('Courier service');
    await page.getByRole('button', { name: 'Send application' }).click();
    await expect(page.locator('.ggds-error-summary').getByRole('link')).toHaveText(['Confirm your answers are true']);
    await page.getByLabel(/I confirm my answers/).check();
    await page.getByRole('button', { name: 'Send application' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Application sent');

    await page.goto('/starter/search.html');
    await page.getByLabel('Search Example Agency').fill('licence fees');
    await expect(page.locator('#search-status')).toContainText('for “licence fees”');
    await expect(page.locator('#search-results a')).toContainText(['Have your say on licence fees for 2027', 'Fees and charges']);
    await expect(page).toHaveURL(/\?q=licence\+fees/);
    await page.locator('#search-results').getByRole('link', { name: 'Fees and charges' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fees and charges');
    await page.getByRole('link', { name: 'Back to GGDS documentation' }).first().click();
    await expect(page).toHaveURL(/\/index\.html$/);
  });

  test('the homepage search goes to results', async ({ page }) => {
    await page.goto('/index.html');
    await page.getByLabel('Search GGDS', { exact: true }).fill('theme');
    await page.getByLabel('Search GGDS', { exact: true }).press('Enter');
    await expect(page).toHaveURL(/search\.html\?q=theme/);
    await expect(page.locator('#search-results > li').first()).toBeVisible();
  });

  test('copy code puts the example HTML on the clipboard', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/get-started/developers.html');
    await page.getByRole('button', { name: 'Copy code' }).first().click();
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('https://cdn.jsdelivr.net/npm/@ggds/css@');
  });

  test('"On this page" links to every section, and pages lead on to the next', async ({ page }) => {
    await page.goto('/components/header.html');
    const contents = page.getByRole('navigation', { name: 'On this page' });
    // Closed on phones, open on wide screens.
    const summary = contents.locator('summary');
    if (!(await contents.locator('details').evaluate((d) => (d as HTMLDetailsElement).open))) await summary.click();
    for (const name of ['When to use', 'When not to use', 'How to use', 'Accessibility', 'Related components']) {
      await expect(contents.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await page.getByRole('navigation', { name: 'Previous and next pages' }).getByRole('link', { name: /Next/ }).click();
    await expect(page.locator('h1')).toHaveText('Footer');
  });
});

test.describe('documentation without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('search lists every page from A to Z', async ({ page }) => {
    await page.goto('/search.html');
    await expect(page.getByRole('heading', { name: 'Every page, A to Z' })).toBeVisible();
    await expect(page.locator('.docs-search__az').getByRole('link', { name: 'Get started', exact: true })).toBeVisible();
  });
});

test('from an example site, one click leads back to the documentation', async ({ page }) => {
  test.skip(!EXAMPLE_SITES, NO_EXAMPLE_SITES);
  await page.goto('/agencies/nca/services.html');
  await page.getByRole('navigation', { name: 'Example site' }).getByRole('link', { name: 'Back to GGDS documentation' }).click();
  await expect(page).toHaveURL(/\/index\.html$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build government websites people can trust');
});

test('the example sites\' drawings render without errors and move like the live sites', async ({ page }) => {
  test.skip(!EXAMPLE_SITES, NO_EXAMPLE_SITES);
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const slug of ['csa', 'dpc', 'gdcl', 'gdnr', 'gi-kace', 'gifec', 'gmet', 'gpcl', 'nca', 'nita', 'pcsrc']) {
    await page.goto(`/agencies/${slug}.html`);
    await expect(page.locator('.ggds-hero__art svg').first(), slug).toBeVisible();
  }
  expect(errors).toEqual([]);
  // A scene's script lights one item at a time; after its interval another item is lit.
  await page.goto('/agencies/gmet.html');
  const kind = () => page.locator('[data-weather-map]').getAttribute('data-kind');
  const first = await kind();
  await expect.poll(kind, { timeout: 8000 }).not.toBe(first);
});

test.describe('ggds-django example site', () => {
  test.skip(!existsSync(fileURLToPath(new URL('../../site/django/form-errors.html', import.meta.url))), 'needs Python and Django (pnpm run test:django)');

  test('after a failed submit the error summary is read first, and its links reach each field', async ({ page }) => {
    await page.goto('/django/form-errors.html');
    const summary = page.locator('.ggds-error-summary');
    await expect(summary).toBeFocused();
    await summary.locator('a[href="#id_contact_0"]').click(); // the radio group "How should we contact you?"
    await expect(page.locator('#id_contact_0')).toBeFocused();
    await expect(page.locator('#id_name')).toHaveAttribute('aria-describedby', 'id_name-hint id_name-error');
    await expect(page.getByRole('group', { name: 'How should we contact you?' })).toBeVisible();
  });

  test('pagination keeps the search', async ({ page }) => {
    await page.goto('/django/search.html');
    await page.setViewportSize({ width: 1024, height: 800 });
    const pages = page.getByRole('navigation', { name: 'Pages of results' });
    await expect(pages.getByRole('link', { name: 'Page 6' })).toHaveAttribute('href', '?q=licence&page=6');
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(pages.getByRole('link', { name: /Next/ })).toHaveAttribute('href', /q=licence/);
  });
});

test('where the page numbers do not fit, the pagination says which page this is', async ({ page }) => {
  await page.goto('/examples/pagination/1-default.html');
  const pages = page.getByRole('navigation', { name: 'Pages of results' });
  const summary = pages.getByText('Page 3 of 12');
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(summary).toBeVisible();
  await expect(pages.getByRole('link')).toHaveText([/^Previous/, /^Next/]);
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(summary).toBeHidden();
  await expect(pages.getByRole('link', { name: 'Page 12' })).toBeVisible();
});

test('a unit sits right beside a short answer', async ({ page }) => {
  await page.goto('/examples/field/7-prefix-suffix.html');
  const boxes = page.locator('.ggds-input-wrapper');
  await expect(boxes).toHaveCount(2);
  for (const box of await boxes.all()) {
    const { spare, unit } = await box.evaluate((el) => {
      const parts = [...el.children].map((c) => c.getBoundingClientRect());
      return { spare: el.clientWidth - parts.reduce((sum, r) => sum + r.width, 0), unit: el.textContent!.trim() };
    });
    expect(Math.abs(spare), unit).toBeLessThanOrEqual(1);
  }
});

// WCAG 2.2.2 (Pause, Stop, Hide): anything that moves on its own stops within 5 seconds, so it needs no pause
// button. Scroll effects are not counted: they move only while people scroll, and only as far as they scroll.
// The hero drawing shows only on wide screens (it is hidden on phones), so this runs at desktop width.
test.describe('moving drawings', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  const onItsOwn = () => document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline);
  for (const [path, movesAtFirst] of [['/index.html', false], ['/regions.html', false]] as const) {
    test(`everything on ${path} stops moving within 5 seconds`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(path);
      if (movesAtFirst) expect(await page.evaluate(`(${onItsOwn})().length`), 'the drawing should move at first').toBeGreaterThan(0);
      await page.waitForTimeout(5100);
      const running = await page.evaluate(`(${onItsOwn})().filter((a) => a.playState === 'running')
        .map((a) => (a.effect?.target?.getAttribute('class') ?? '?') + ' (' + a.animationName + ')')`);
      expect(running).toEqual([]);
    });
  }
});

// Layout classes (packages/css/src/components/layout.css): one column on phones, more as the screen allows, and the
// same space between the parts of a stack whatever their own margins.
test('layout classes change columns at the breakpoints', async ({ page }) => {
  const columns = (selector: string) => page.locator(selector).evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  for (const [width, grid, aside] of [[375, 1, 1], [800, 2, 1], [1280, 3, 2]] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/examples/layout/2-grid.html');
    expect(await columns('[data-test="grid-3"]'), `grid at ${width}px`).toBe(grid);
    await page.goto('/examples/layout/1-with-aside.html');
    expect(await columns('[data-test="with-aside"]'), `side column at ${width}px`).toBe(aside);
  }
  // In a stack, a paragraph's own margin is replaced by the stack's gap (spacing 4, 16px at the default text size).
  const gaps = await page.locator('[data-test="with-aside"] > .ggds-stack > p').evaluateAll((ps) => ps.map((p) => {
    const s = getComputedStyle(p);
    return [s.marginBlockStart, s.marginBlockEnd];
  }));
  expect(gaps).toEqual([['16px', '0px'], ['16px', '0px']]);
});

test('character count updates as people type and tells screen readers when they pause', async ({ page }) => {
  await page.goto('/examples/character-count/1-default.html');
  const field = page.locator('.ggds-character-count');
  const status = field.locator('.ggds-character-count__status');
  const live = field.locator('[aria-live="polite"]');
  await expect(status).toHaveText('You have 500 characters remaining');
  await expect(status).toHaveAttribute('aria-hidden', 'true');
  // The limit stays the textarea's description, hidden.
  await expect(page.locator('#details')).toHaveAttribute('aria-describedby', 'details-hint details-info');
  await expect(page.locator('#details-info')).toHaveClass(/ggds-visually-hidden/);
  await page.locator('#details').fill('x'.repeat(499));
  await expect(status).toHaveText('You have 1 character remaining');
  await expect(live).toHaveText('You have 1 character remaining', { timeout: 3000 });
  await page.locator('#details').fill('x'.repeat(503));
  await expect(status).toHaveText('You have 3 characters too many');
  await expect(status).toHaveClass(/ggds-character-count__status--over/);
  await expect(page.locator('#details')).toHaveClass(/ggds-character-count__textarea--over/);
  // Nothing is cut off: there is no maxlength.
  await expect(page.locator('#details')).toHaveValue('x'.repeat(503));
});

test.describe('character count without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('shows the limit as a hint', async ({ page }) => {
    await page.goto('/examples/character-count/1-default.html');
    await expect(page.locator('#details-info')).toBeVisible();
    await expect(page.locator('#details-info')).toHaveText('You can enter up to 500 characters');
  });
});

test('breadcrumb arrows are level with their words, and a trail of two keeps its back arrow on a phone', async ({ page }) => {
  await page.goto('/foundations.html');
  for (const [width, nth] of [[1280, 1], [390, 0]] as const) {
    await page.setViewportSize({ width, height: 800 });
    const item = page.locator('.ggds-breadcrumbs__item').nth(nth);
    await expect(item).toBeVisible();
    const look = await item.evaluate((li) => ({ level: getComputedStyle(li).alignItems, arrow: getComputedStyle(li, '::before').content, size: getComputedStyle(li, '::before').width }));
    expect(look, `at ${width} px`).toEqual({ level: 'center', arrow: '""', size: '16px' });
  }
});

test('the language switcher names each language in its own language', async ({ page }) => {
  await page.goto('/examples/language-switcher/1-default.html');
  const links = page.locator('.ggds-language-switcher__link');
  await expect(links).toHaveCount(6);
  for (const [code, own] of [['en', 'English'], ['tw', 'Twi'], ['ee', 'Eʋegbe'], ['gaa', 'Gã'], ['ha', 'Hausa'], ['dag', 'Dagbanli']]) {
    const link = page.locator(`.ggds-language-switcher__link[lang="${code}"]`);
    await expect(link).toHaveText(own);
    await expect(link).toHaveAttribute('hreflang', code);
  }
  await expect(page.locator('[aria-current="true"]')).toHaveText('English');
  await page.locator('.ggds-language-switcher__button').click();
  await expect(links.first()).toBeVisible();
  for (const box of await Promise.all((await links.all()).map((l) => l.boundingBox()))) expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
});

test.describe('cookie banner without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the cookie banner offers both choices equally, without JavaScript', async ({ page }) => {
    await page.goto('/examples/cookie-banner/1-question.html');
    const banner = page.getByRole('region', { name: 'Cookies on Example Agency' });
    await expect(banner).toBeVisible();
    const accept = banner.getByRole('button', { name: 'Accept analytics cookies' });
    const reject = banner.getByRole('button', { name: 'Reject analytics cookies' });
    await expect(accept).toHaveAttribute('type', 'submit');
    await expect(reject).toHaveAttribute('type', 'submit');
    // The same style and the same size: rejecting is as easy as accepting.
    expect(await accept.getAttribute('class')).toBe(await reject.getAttribute('class'));
    const [a, r] = await Promise.all([accept.boundingBox(), reject.boundingBox()]);
    expect(Math.abs((a?.height ?? 0) - (r?.height ?? 0))).toBeLessThanOrEqual(1);
    await expect(banner.locator('form')).toHaveAttribute('method', 'post');
  });
});

// Transactional components: task list, password input, code input, dialog and timeout warning.
test('task list: the whole row opens the section, and screen readers hear its status', async ({ page }) => {
  await page.goto('/examples/task-list/1-application.html');
  const link = page.getByRole('link', { name: 'Upload your documents' });
  await expect(link).toHaveAccessibleDescription('Your Ghana Card and a photo of the canoe In progress');
  // Clicking the status, at the far end of the row, follows the link: the link covers the whole row.
  const status = await page.locator('#task-documents-status').boundingBox();
  await page.mouse.click((status?.x ?? 0) + (status?.width ?? 0) / 2, (status?.y ?? 0) + (status?.height ?? 0) / 2);
  await expect(page).toHaveURL(/#documents$/);
  // A section that cannot start yet is not a link, and says so in words.
  await expect(page.getByRole('link', { name: 'Pay the fee' })).toHaveCount(0);
  await expect(page.locator('#task-pay-status')).toHaveText('Cannot start yet');
  const row = await page.locator('.ggds-task-list__item').first().boundingBox();
  expect(row?.height ?? 0).toBeGreaterThanOrEqual(44);
});

test('password input: Show reveals the password, says so, and hides it again when the form is sent', async ({ page }) => {
  await page.goto('/examples/password-input/1-sign-in.html');
  const input = page.locator('#password');
  const toggle = page.getByRole('button', { name: 'Show password' });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveText('Show');
  await input.fill('correct horse');
  await toggle.click();
  await expect(input).toHaveAttribute('type', 'text');
  await expect(page.getByRole('button', { name: 'Hide password' })).toHaveText('Hide');
  await expect(page.locator('.ggds-password-input [aria-live="polite"]')).toHaveText('Your password is visible');
  await page.getByRole('button', { name: 'Hide password' }).click();
  await expect(input).toHaveAttribute('type', 'password');
  await expect(page.locator('.ggds-password-input [aria-live="polite"]')).toHaveText('Your password is hidden');
  // Shown, then the form is sent: the field is a password field again first.
  await page.getByRole('button', { name: 'Show password' }).click();
  await page.evaluate(() => {
    const form = document.createElement('form');
    form.addEventListener('submit', (e) => e.preventDefault());
    const field = document.querySelector('.ggds-password-input');
    field?.before(form);
    if (field) form.append(field);
    form.requestSubmit();
  });
  await expect(input).toHaveAttribute('type', 'password');
});

test.describe('password input without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('is a plain password field with no button', async ({ page }) => {
    await page.goto('/examples/password-input/1-sign-in.html');
    await expect(page.locator('#password')).toHaveAttribute('type', 'password');
    await expect(page.locator('.ggds-password-input__toggle')).toBeHidden();
  });
});

test('code input: one box that phones can fill in, and keeps leading zeros', async ({ page }) => {
  await page.goto('/examples/code-input/1-sms-code.html');
  const code = page.getByLabel('Enter the code we sent you');
  await expect(code).toHaveAttribute('autocomplete', 'one-time-code');
  await expect(code).toHaveAttribute('inputmode', 'numeric');
  await expect(code).toHaveAttribute('type', 'text');
  await code.fill('012 345');
  await expect(code).toHaveValue('012 345');
  await expect(page.locator('.ggds-input--code')).toHaveCount(1);
});

test('dialog: the link opens it, Escape and Cancel close it, and focus goes back to the link', async ({ page }) => {
  await page.goto('/examples/dialog/1-confirm.html');
  const opener = page.getByRole('link', { name: 'Delete draft' });
  const dialog = page.getByRole('dialog', { name: 'Delete this draft?' });
  await expect(dialog).toBeHidden();
  await expect(opener).toHaveAttribute('aria-haspopup', 'dialog');
  await opener.click();
  await expect(dialog).toBeVisible();
  // Focus starts on the safe choice.
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.press('Enter');
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  expect(page.url()).not.toContain('#delete-draft-page');
});

test.describe('dialog without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the link goes to the confirmation page instead', async ({ page }) => {
    await page.goto('/examples/dialog/1-confirm.html');
    await page.getByRole('link', { name: 'Delete draft' }).click();
    await expect(page).toHaveURL(/#delete-draft-page$/);
  });
});

test('timeout warning: opens before the end, Stay signed in extends the session, and time running out signs people out', async ({ page }) => {
  await page.clock.install();
  await page.goto('/examples/timeout-warning/1-default.html');
  const dialog = page.getByRole('dialog', { name: 'You will be signed out soon' });
  await expect(dialog).toBeHidden();
  // The example signs out after 123 seconds and warns 120 seconds before.
  await page.clock.runFor(4000);
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stay signed in' })).toBeFocused();
  await expect(dialog).toHaveAccessibleDescription('To protect your information, we will sign you out in 2 minutes.');
  // The live region stays quiet on open (the description is read), then repeats the whole message at each milestone.
  const live = dialog.locator('[aria-live]');
  await expect(live).toHaveText('');
  await page.clock.runFor(61_000);
  await expect(dialog.locator('.ggds-timeout-warning__time')).toHaveText(/^\d+ seconds$/);
  await expect(live).toHaveText('To protect your information, we will sign you out in 1 minute.');
  // Stay signed in: the keep-alive address is requested and the count starts again.
  const keepAlive = page.waitForRequest((r) => r.url().includes('/examples/timeout-warning/1-default.html') && r.resourceType() === 'fetch');
  await page.getByRole('button', { name: 'Stay signed in' }).click();
  await keepAlive;
  await expect(dialog).toBeHidden();
  // Escape keeps people signed in too.
  await page.clock.runFor(4000);
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  // Nobody there: time runs out, and the page goes to the sign-out address.
  await page.clock.runFor(124_000);
  await expect(page).toHaveURL(/#signed-out$/);
});

test.describe('timeout warning, the session and other tabs', () => {
  test('if the session has already ended, Stay signed in goes to the sign-out page', async ({ page }) => {
    await page.clock.install();
    await page.route('**/examples/timeout-warning/1-default.html', (route) =>
      (route.request().resourceType() === 'fetch' ? route.fulfill({ status: 401, body: '' }) : route.continue()));
    await page.goto('/examples/timeout-warning/1-default.html');
    await page.clock.runFor(4000);
    await page.getByRole('button', { name: 'Stay signed in' }).click();
    await expect(page).toHaveURL(/#signed-out$/);
  });

  test('a tab where people are working keeps the warning closed in another tab', async ({ context }) => {
    await context.clock.install();
    const idle = await context.newPage();
    await idle.goto('/examples/timeout-warning/1-default.html');
    await idle.clock.runFor(4000);
    const dialog = idle.getByRole('dialog', { name: 'You will be signed out soon' });
    await expect(dialog).toBeVisible();
    // People open another page of the website: the session starts again, and the idle tab follows.
    const busy = await context.newPage();
    await busy.goto('/examples/timeout-warning/1-default.html');
    await idle.clock.runFor(2000);
    await expect(dialog).toBeHidden();
  });
});

// Feedback: "Did this page help you?" sends the answer and the page's address with no script, and says thank you.
test('feedback: an answer sends the page address, and the thank-you is announced', async ({ page }) => {
  await page.goto('/examples/feedback/1-default.html');
  const sent: string[] = [];
  // The documentation points the example's form at a placeholder page (links/), as it does every example link.
  await page.route('**/links/1-default-feedback.html', async (route) => {
    sent.push(route.request().postData() ?? '');
    await route.fulfill({ status: 200, contentType: 'text/html', body: '<p>OK</p>' });
  });
  const no = page.getByRole('button', { name: 'No this page did not help me', exact: true });
  await expect(page.getByRole('button', { name: 'Yes this page helped me', exact: true })).toBeVisible();
  expect((await no.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  await no.click();
  await expect.poll(() => sent.length).toBe(1);
  const answer = new URLSearchParams(sent[0]);
  expect(answer.get('helpful')).toBe('no');
  expect(answer.get('page')).toBe('/services/apply-for-a-licence/');
  await expect(page.getByRole('link', { name: 'Report a problem with this page' })).toHaveCount(0); // left the page

  await page.goto('/examples/feedback/2-thanks.html');
  await expect(page.getByRole('status')).toHaveText('Thank you for your feedback.');
  await expect(page.getByRole('link', { name: 'Report a problem with this page' })).toBeVisible(); // its address: the unit tests
});

test('scroll effects: still and fully visible for everyone, with or without reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/examples/motion/2-scene.html');
    const problems = await page.locator('.ggds-scene__part').evaluateAll((parts) => parts.flatMap((part) => {
      const style = getComputedStyle(part);
      return style.animationName === 'none' && Number(style.opacity) === 1
        ? []
        : [`${part.getAttribute('class')}: animation ${style.animationName}, opacity ${style.opacity}`];
    }));
    expect(problems, reducedMotion).toEqual([]);
    expect(await page.locator('.ggds-scene').evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(800 * 1.5);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    expect(await page.locator('.ggds-scene__part--5').evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1);
    expect(await page.locator('.ggds-scene__part--5').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  }
});

test('hero art is still without reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/components/hero.html');
  // No built page carries the drawing in this build (it is on the agencies' example sites), so add one with the
  // classes that used to orbit, float and pulse on load.
  await page.evaluate(() => {
    const art = document.createElement('div');
    art.className = 'ggds-hero__art';
    art.innerHTML = '<svg viewBox="0 0 560 500"><circle class="ggds-hero-art__orbit" cx="280" cy="250" r="200"/><circle class="ggds-hero-art__orbit ggds-hero-art__orbit--reverse" cx="280" cy="250" r="160"/><g class="ggds-hero-art__plane"><rect width="10" height="10"/></g><g class="ggds-hero-art__plane ggds-hero-art__plane--front"><rect width="10" height="10"/></g><g><circle class="ggds-hero-art__pulse" r="8"/><circle class="ggds-hero-art__pulse" r="8"/></g></svg>';
    (document.querySelector('.ggds-hero') ?? document.body).append(art);
  });
  const art = page.locator('.ggds-hero__art *');
  expect(await art.count()).toBeGreaterThan(0);
  const moving = await art.evaluateAll((elements) => elements
    .filter((el) => getComputedStyle(el).animationName !== 'none')
    .map((el) => `${el.tagName}.${el.getAttribute('class') ?? ''}: ${getComputedStyle(el).animationName}`));
  expect(moving).toEqual([]);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });

  test('a stacked table shows each row as a card, each cell under its column name, and stays a table to screen readers', async ({ page }) => {
    await page.goto('/components/table.html');
    const table = page.locator('table.ggds-table--stack', { hasText: 'Keyboard only' });
    await expect(table).toHaveAttribute('data-ggds-stacked', '');
    await expect(table).toHaveAttribute('role', 'table');
    const row = table.locator('tbody tr').first();
    await expect(row).toHaveAttribute('role', 'row');
    expect(await row.evaluate((el) => getComputedStyle(el).display)).toBe('block');
    await expect(row.locator('td').first()).toHaveAttribute('data-label', 'Result');
    await expect(row.locator('th')).toHaveAttribute('role', 'rowheader');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test('the showcase\'s swipe rows scroll sideways on Make a website, and never make the page scroll', async ({ page }) => {
    await page.goto('/make-a-website.html');
    const row = page.locator('.docs-showcase.ggds-scroll-row').first();
    expect(await row.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});

test.describe('the documentation\'s phone menu', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('Escape closes it, and focus goes back to the Menu button', async ({ page }) => {
    await page.goto('/builder.html');
    const menu = page.locator('.docs-menu');
    const button = page.locator('.docs-menu__button');
    await button.click();
    await expect(menu).toHaveAttribute('open', '');
    // From a link in the menu.
    await page.locator('.docs-nav--phone .docs-nav__link').first().focus();
    await page.keyboard.press('Escape');
    await expect(menu).not.toHaveAttribute('open', '');
    await expect(button).toBeFocused();
    await expect(page.locator('.docs-nav--phone')).toBeHidden();
    // From the button itself, opened from the keyboard.
    await page.keyboard.press('Enter');
    await expect(menu).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(menu).not.toHaveAttribute('open', '');
    await expect(button).toBeFocused();
  });
  test('Tab past its last link closes it, so focus never lands under its panel (2.4.11)', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit, like Safari by default, does not stop on links with Tab');
    await page.goto('/components/button.html');
    const menu = page.locator('.docs-menu');
    const button = page.locator('.docs-menu__button');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(menu).toHaveAttribute('open', '');
    for (let i = 0; i < 8; i++) await page.keyboard.press('Tab');
    await expect(menu).not.toHaveAttribute('open', '');
    // What has focus is what is drawn at its centre: nothing covers it.
    expect(await page.evaluate(() => {
      const a = document.activeElement as HTMLElement;
      const r = a.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return a !== document.body && !!top && (a === top || a.contains(top));
    })).toBe(true);
  });

  test('a tap outside closes it, and the search field then shows its preview', async ({ page }) => {
    await page.goto('/components/button.html');
    const menu = page.locator('.docs-menu');
    await page.locator('.docs-menu__button').click();
    await expect(menu).toHaveAttribute('open', '');
    // Below the open panel, in the page's margin.
    await page.mouse.click(4, 830);
    await expect(menu).not.toHaveAttribute('open', '');
    await page.locator('.docs-menu__button').click();
    await expect(menu).toHaveAttribute('open', '');
    await page.locator('#docs-q').click();
    await expect(menu).not.toHaveAttribute('open', '');
    await page.locator('#docs-q').fill('button');
    await expect(page.locator('#docs-preview')).toBeVisible();
  });
});

test.describe('search suggestions', () => {
  const wireSuggestions = (page: Page) => page.evaluate(async () => {
    const { initSearch } = await import('/assets/js/index.js');
    const form = document.querySelector('.ggds-search') as HTMLFormElement;
    const action = form.getAttribute('action') ?? '/search';
    initSearch(form, {
      suggest: (query: string) => fetch(`${action}?q=${encodeURIComponent(query)}`, { headers: { accept: 'application/json' } })
        .then((response) => response.json() as Promise<{ text: string }[]>),
    });
  });
  const stubSuggestions = (page: Page) => page.route((url) => url.searchParams.has('q'), async (route) => {
    if (route.request().resourceType() !== 'fetch') { await route.continue(); return; }
    const q = new URL(route.request().url()).searchParams.get('q') ?? '';
    const texts = [`${q} renewal`, `${q} fees`, `${q} office locations`];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(texts.map((text) => ({ text }))) });
  });

  test('Arrow keys move the active option and Enter chooses it', async ({ page }) => {
    await stubSuggestions(page);
    await page.goto('/examples/search/1-hero.html');
    await wireSuggestions(page);
    const input = page.getByLabel('Search services');
    await input.fill('passp');
    const options = page.getByRole('listbox').getByRole('option');
    await expect(options).toHaveCount(3);
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await input.press('ArrowDown');
    await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
    await expect(input).toHaveAttribute('aria-activedescendant', /option-0$/);
    await input.press('ArrowDown');
    await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
    await input.press('ArrowUp');
    await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
    await input.press('Enter');
    await expect(page).toHaveURL(/[?&]q=passp.renewal/);
  });

  test('Escape closes and then clears; Tab closes', async ({ page }) => {
    await stubSuggestions(page);
    await page.goto('/examples/search/1-hero.html');
    await wireSuggestions(page);
    const input = page.getByLabel('Search services');
    await input.fill('passp');
    await expect(page.getByRole('listbox').getByRole('option')).toHaveCount(3);
    await input.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(input).toHaveValue('passp');
    await input.press('Escape');
    await expect(input).toHaveValue('');
    await input.fill('passp');
    await expect(page.getByRole('listbox').getByRole('option')).toHaveCount(3);
    await input.press('Tab');
    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Search' })).toBeFocused();
  });

  test('stale suggestion responses never replace a newer result set', async ({ page }) => {
    await page.clock.install();
    await page.goto('/examples/search/1-hero.html');
    await page.evaluate(async () => {
      const { initSearch } = await import('/assets/js/index.js');
      const pending = new Map<string, (value: { text: string }[]) => void>();
      (window as unknown as Record<string, (q: string, items: { text: string }[]) => void>).__resolveSearch =
        (q, items) => pending.get(q)?.(items);
      initSearch(document.querySelector('.ggds-search') as HTMLFormElement, {
        suggest: (query: string) => new Promise<{ text: string }[]>((resolve) => { pending.set(query, resolve); }),
      });
    });
    const resolve = (q: string, items: { text: string }[]) =>
      page.evaluate(([query, value]) => (window as unknown as Record<string, (q: string, items: { text: string }[]) => void>).__resolveSearch(query, value), [q, items] as const);
    const input = page.getByLabel('Search services');
    await input.fill('passp');
    await page.clock.runFor(200);
    await input.fill('passport');
    await page.clock.runFor(200);
    await resolve('passport', [{ text: 'passport renewal' }]);
    await expect(page.getByRole('listbox').getByRole('option')).toHaveText(['passport renewal']);
    await resolve('passp', [{ text: 'passp fees' }]);
    await page.clock.runFor(200);
    await expect(page.getByRole('listbox').getByRole('option')).toHaveText(['passport renewal']);
  });

  test('recent searches are capped at five and blocked storage does not break search', async ({ page }) => {
    await page.goto('/examples/search/1-hero.html');
    // Recent searches are opt-in. Starting search again after each Back is harmless (it starts once per form) and
    // covers a browser that reloads the page instead of restoring it.
    const wireRecent = () => page.evaluate(async () => {
      const { initSearch } = await import('/assets/js/index.js');
      initSearch(document.querySelector('.ggds-search') as HTMLFormElement, { suggest: () => Promise.resolve([]), recent: true });
    });
    const input = page.getByLabel('Search services');
    const terms = ['passport renewal', 'ghana card replacement', 'driving licence test', 'birth certificate', 'tax return', 'business permit'];
    for (const term of terms) {
      await wireRecent();
      await input.fill(term);
      await input.press('Enter');
      await expect(page).toHaveURL(/[?&]q=/);
      await page.goBack();
      await expect(page).toHaveURL(/1-hero/);
    }
    await wireRecent();
    await input.focus();
    const recent = page.getByRole('listbox').getByRole('option');
    await expect(recent).toHaveCount(5);
    await expect(recent.first()).toContainText('business permit');
    await expect(recent.nth(4)).toContainText('ghana card replacement');
    // Blocked storage: suggestions and search keep working with nowhere to remember.
    await page.addInitScript(() => {
      const block = () => { throw new Error('storage blocked'); };
      window.localStorage.setItem = block;
      window.localStorage.getItem = block;
      window.localStorage.removeItem = block;
    });
    await page.reload();
    await wireRecent();
    await page.getByLabel('Search services').fill('visa fees');
    await page.getByLabel('Search services').press('Enter');
    await expect(page).toHaveURL(/[?&]q=visa.fees/);
  });

  test('no horizontal scrolling at 320px, with the button kept', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/examples/search/4-phone.html');
    await expect(page.getByRole('button', { name: 'Search' })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the icon stays at the inline start and button at the inline end in RTL', async ({ page }) => {
    await page.goto('/examples/search/1-hero.html');
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    const icon = (await page.locator('.ggds-search__icon').boundingBox())!;
    const button = (await page.locator('.ggds-search__button').boundingBox())!;
    expect(icon.x).toBeGreaterThan(button.x + button.width - 1);
  });

  test('the focus ring goes round the whole search box, not the field inside it as well', async ({ page }) => {
    await page.goto('/examples/search/1-hero.html');
    await page.getByLabel('Search services').focus();
    await expect(page.locator('.ggds-search')).toHaveCSS('outline-style', 'solid');
    await expect(page.locator('.ggds-search')).not.toHaveCSS('box-shadow', 'none');
    await expect(page.getByLabel('Search services')).toHaveCSS('outline-width', '0px');
    await expect(page.getByLabel('Search services')).toHaveCSS('box-shadow', 'none');
  });
});

test.describe('search without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('plain GET search works without JavaScript', async ({ page }) => {
    await page.goto('/examples/search/1-hero.html');
    await expect(page.locator('form.ggds-search')).toHaveAttribute('method', /get/i);
    await expect(page.getByLabel('Search services')).toHaveAttribute('name', 'q');
    await page.getByLabel('Search services').fill('passport');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page).toHaveURL(/[?&]q=passport/);
  });
});

test.describe('dialog close behaviour', () => {
  test('dialog: the link opens it, Escape, Close and Cancel close it, and focus goes back to the link', async ({ page }) => {
    await page.goto('/examples/dialog/1-confirm.html');
    const opener = page.getByRole('link', { name: 'Delete draft' });
    const dialog = page.getByRole('dialog', { name: 'Delete this draft?' });
    const close = page.getByRole('button', { name: 'Close' });
    const cancel = page.getByRole('button', { name: 'Cancel' });

    await opener.click();
    await expect(dialog).toBeVisible();
    await close.click();
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    await opener.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    await opener.click();
    await expect(dialog).toBeVisible();
    await cancel.click();
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test('dialog: close waits for the tray transition and reduced motion closes immediately', async ({ page }) => {
    await page.clock.install();
    await page.goto('/examples/dialog/1-confirm.html');
    const opener = page.getByRole('link', { name: 'Delete draft' });
    const dialog = page.getByRole('dialog', { name: 'Delete this draft?' });
    // A closed <dialog> leaves the accessibility tree, so after closing starts it is located by its id.
    const tray = page.locator('#delete-draft');

    await opener.click();
    await expect(dialog).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(tray).toHaveClass(/ggds-dialog--closing/);
    await expect(tray).toBeVisible();
    await page.clock.runFor(400);
    await expect(tray).toBeHidden();

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await opener.click();
    await expect(tray).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(tray).toBeHidden();
    await expect(tray).not.toHaveClass(/ggds-dialog--closing/);
  });
});

test.describe('disclosure', () => {
  test(`the accordion's sections open on their own, and Show all sections opens every one and flips its label`, async ({ page }) => {
    await page.goto('/examples/disclosure/1-accordion.html');
    const showAll = page.getByRole('button', { name: 'Show all sections' });
    await expect(showAll).toBeVisible();
    await expect(showAll).toHaveAttribute('aria-expanded', 'false');
    const sections = page.locator('details.ggds-disclosure');
    await expect(sections).toHaveCount(3);
    await expect(sections.nth(0)).toHaveAttribute('open', '');
    await expect(sections.nth(1)).not.toHaveAttribute('open', '');
    await expect(sections.nth(2)).not.toHaveAttribute('open', '');

    const secondContent = sections.nth(1).locator('.ggds-disclosure__content');
    await expect(secondContent).toBeHidden();
    await sections.nth(1).locator('.ggds-disclosure__summary').click();
    await expect(secondContent).toBeVisible();

    await showAll.click();
    for (const section of [sections.nth(0), sections.nth(1), sections.nth(2)]) {
      await expect(section).toHaveAttribute('open', '');
    }
    const hideAll = page.getByRole('button', { name: 'Hide all sections' });
    await expect(hideAll).toHaveAttribute('aria-expanded', 'true');

    await hideAll.click();
    for (const section of [sections.nth(0), sections.nth(1), sections.nth(2)]) {
      await expect(section).not.toHaveAttribute('open', '');
    }

    await page.goto('/examples/disclosure/2-states.html');
    const singles = page.locator('details.ggds-disclosure');
    await expect(singles).toHaveCount(2);
    await expect(singles.nth(0)).not.toHaveAttribute('open', '');
    await expect(singles.nth(0).locator('.ggds-disclosure__content')).toBeHidden();
    await expect(singles.nth(1)).toHaveAttribute('open', '');
    await expect(singles.nth(1).locator('.ggds-disclosure__content')).toBeVisible();
  });
});

test('a button keeps its width as it turns busy, then done', async ({ page }) => {
  await page.goto('/examples/button/3-states.html');
  const widths = await page.locator('[data-ggds-states]').first().evaluate((button: HTMLElement) => ['', 'busy', 'done'].map((state) => {
    button.dataset['state'] = state;
    if (!state) delete button.dataset['state'];
    return button.getBoundingClientRect().width;
  }));
  expect(new Set(widths).size, `widths: ${widths.join(', ')}`).toBe(1);
});

test('with less motion, the arrows still show which sections are open', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const arrow = (el: Element, part: string) => getComputedStyle(el, part).transform;
  for (const [example, part] of [['1-accordion', '::after'], ['2-states', '::before']] as const) {
    await page.goto(`/examples/disclosure/${example}.html`);
    const open = await page.locator('.ggds-disclosure[open] > .ggds-disclosure__summary').first().evaluate(arrow, part);
    const closed = await page.locator('.ggds-disclosure:not([open]) > .ggds-disclosure__summary').first().evaluate(arrow, part);
    expect(open, example).not.toBe(closed);
  }
  await page.goto('/examples/disclosure/1-accordion.html');
  const showAll = page.locator('.ggds-accordion__show-all');
  const before = await showAll.evaluate(arrow, '::after');
  await showAll.click();
  await expect(showAll).toHaveAttribute('aria-expanded', 'true');
  expect(await showAll.evaluate(arrow, '::after'), 'Show all sections').not.toBe(before);
});

test.describe('accordion without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('native details keeps working without JavaScript', async ({ page }) => {
    await page.goto('/examples/disclosure/1-accordion.html');
    const bodies = page.locator('.ggds-disclosure__content');
    await expect(bodies.nth(1)).toBeHidden();
    await page.locator('.ggds-disclosure__summary').nth(1).click();
    await expect(bodies.nth(1)).toBeVisible();
    await expect(page.locator('.ggds-accordion__show-all')).toBeHidden();
  });
});

test.describe('hero', () => {
  test('the seal is hidden from screen readers and hidden under 64rem', async ({ page }) => {
    await page.goto('/examples/hero/1-default.html');
    const seal = page.locator('.ggds-hero__seal');
    await expect(seal).toHaveAttribute('alt', '');
    await page.setViewportSize({ width: 800, height: 800 });
    await expect(seal).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(seal).toBeVisible();
  });

  test('words on a photo have no box behind them, and the photo’s credit can be read', async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto('/examples/hero/3-photo.html');
      await page.evaluate((scheme) => document.documentElement.setAttribute('data-ggds-scheme', scheme), colorScheme);
      await expect(page.locator('.ggds-hero__body')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      const credit = await page.locator('.ggds-hero__credit').evaluate((e) => getComputedStyle(e).color.match(/\d+/g)!.map(Number));
      expect(Math.min(...credit), `${colorScheme}: ${credit}`).toBeGreaterThan(150); // light words, on the dark foot of the photo
    }
  });

  test('every hero works at 320px with a wide font', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 320, height: 800 }, bypassCSP: true });
    const page = await context.newPage();
    for (const file of ['1-default', '2-service', '3-photo', '4-deadline', '5-urgent', '6-page-heading']) {
      await page.goto(`/examples/hero/${file}.html`);
      await page.addStyleTag({ content: 'html{font-size:125% !important}' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${file} at 320px with a wide font`).toBeLessThanOrEqual(0);
    }
    await context.close();
  });
});

test.describe('sheet', () => {
  test('sheet uses the dialog keyboard behaviour and returns focus to its trigger', async ({ page }) => {
    await page.goto('/examples/sheet/1-phone-sheet.html');
    const trigger = page.getByRole('link', { name: 'Choose how to pay' });
    const sheet = page.getByRole('dialog', { name: 'How do you want to pay?' });

    await trigger.click();
    await expect(sheet).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(sheet).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('the bottom-edge layout applies only below the tablet breakpoint', async ({ page }) => {
    const bottom = (selector: string) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().bottom);
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/examples/sheet/1-phone-sheet.html');
    await page.getByRole('link', { name: 'Choose how to pay' }).click();
    await expect(page.locator('.ggds-dialog--sheet')).toBeVisible();
    await expect.poll(() => bottom('.ggds-dialog--sheet')).toBeGreaterThanOrEqual(798);
    await page.keyboard.press('Escape');

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.getByRole('link', { name: 'Choose how to pay' }).click();
    await expect(page.locator('.ggds-dialog--sheet')).toBeVisible();
    const height = await page.evaluate(() => window.innerHeight);
    await expect.poll(() => bottom('.ggds-dialog--sheet')).toBeLessThan(height - 100);
    const top = await page.locator('.ggds-dialog--sheet').evaluate((el) => el.getBoundingClientRect().top);
    expect(top).toBeGreaterThan(100);
  });

  test('reduced motion closes immediately', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/examples/sheet/1-phone-sheet.html');
    const trigger = page.getByRole('link', { name: 'Choose how to pay' });
    const sheet = page.getByRole('dialog', { name: 'How do you want to pay?' });
    await trigger.click();
    await expect(sheet).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(sheet).toBeHidden();
  });
});

test.describe('toast', () => {
  const create = (page: Page, options: string) => page.evaluate(async (args) => {
    const { toast } = await import('/assets/js/index.js');
    const withAction = args === 'action' ? { message: 'Draft saved', action: { label: 'Undo', onClick: () => {} } } :
      args === 'danger' ? { message: 'Payment failed', tone: 'danger' as const } :
      args === 'zero' ? { message: 'Kept note', timeout: 0 } : { message: args };
    toast(withAction);
  }, options);

  test('one polite region is reused and danger alone uses role=alert', async ({ page }) => {
    await page.goto('/examples/search/1-hero.html');
    await create(page, 'Draft saved');
    await create(page, 'danger');
    await expect(page.locator('.ggds-toast-region')).toHaveCount(1);
    await expect(page.locator('.ggds-toast-region')).toHaveAttribute('role', 'status');
    await expect(page.locator('.ggds-toast--danger')).toHaveAttribute('role', 'alert');
    await expect(page.locator('.ggds-toast[role="alert"]')).toHaveCount(1);
  });

  test('default timeouts are 6 seconds and 8 seconds with an action, paused on hover and focus', async ({ page }) => {
    await page.clock.install();
    await page.goto('/examples/search/1-hero.html');
    await create(page, 'Plain note');
    const plain = page.locator('.ggds-toast', { hasText: 'Plain note' });
    await expect(plain).toBeVisible();
    await page.clock.runFor(5900);
    await expect(plain).toBeVisible();
    await page.clock.runFor(200);
    await expect(plain).toBeHidden();

    await create(page, 'action');
    const withAction = page.locator('.ggds-toast', { hasText: 'Draft saved' }).last();
    await expect(withAction).toBeVisible();
    await page.clock.runFor(7900);
    await expect(withAction).toBeVisible();
    await page.clock.runFor(200);
    await expect(withAction).toBeHidden();

    await create(page, 'Hovered note');
    const hovered = page.locator('.ggds-toast', { hasText: 'Hovered note' });
    await hovered.hover();
    await page.clock.runFor(10_000);
    await expect(hovered).toBeVisible();
    await page.mouse.move(5, 5);
    await page.clock.runFor(6000);
    await expect(hovered).toBeHidden();

    await create(page, 'Focused note');
    const focused = page.locator('.ggds-toast', { hasText: 'Focused note' });
    await focused.getByRole('button', { name: 'Close' }).focus();
    await page.clock.runFor(7000);
    await expect(focused).toBeVisible();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.clock.runFor(6100);
    await expect(focused).toBeHidden();
  });

  test('danger and timeout 0 stay until dismissed and no more than 3 toasts are visible', async ({ page }) => {
    await page.clock.install();
    await page.goto('/examples/search/1-hero.html');
    await create(page, 'First note');
    await create(page, 'Second note');
    await create(page, 'Third note');
    await create(page, 'danger');
    await create(page, 'zero');
    await expect(page.locator('.ggds-toast')).toHaveCount(3);
    await page.clock.runFor(60_000);
    await expect(page.locator('.ggds-toast')).toHaveCount(2);
    await expect(page.locator('.ggds-toast--danger')).toBeVisible();
    await expect(page.locator('.ggds-toast', { hasText: 'Kept note' })).toBeVisible();
    for (const name of ['Payment failed', 'Kept note']) {
      await page.locator('.ggds-toast', { hasText: name }).getByRole('button', { name: 'Close' }).click();
    }
    await page.clock.runFor(200);
    await expect(page.locator('.ggds-toast')).toHaveCount(0);
  });

  test('dismiss runs the exit motion and reduced motion removes immediately', async ({ page }) => {
    // Paused, not just installed: an installed clock still runs in real time, so on a busy machine the exit timer
    // could fire before the leaving class was checked (2 failures in 40 runs).
    await page.clock.install({ time: new Date('2026-12-21T09:00:00') });
    await page.goto('/examples/search/1-hero.html');
    await page.clock.pauseAt(new Date('2026-12-21T09:01:00'));
    await create(page, 'Exit me');
    const toast = page.locator('.ggds-toast', { hasText: 'Exit me' });
    await toast.getByRole('button', { name: 'Close' }).click();
    await expect(toast).toHaveClass(/ggds-toast--leaving/);
    await expect(toast).toBeVisible();
    await page.clock.runFor(200);
    await expect(toast).toBeHidden();

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await create(page, 'Gone at once');
    const instant = page.locator('.ggds-toast', { hasText: 'Gone at once' });
    await instant.getByRole('button', { name: 'Close' }).click();
    await expect(instant).toBeHidden();
  });
});

test.describe('header mega menu', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the mega menu opens one panel at a time and switches panels without closing', async ({ page }) => {
    await page.goto('/examples/header/3-mega-menu.html');
    const services = page.getByRole('button', { name: 'Services' });
    const guidance = page.getByRole('button', { name: 'Guidance' });
    await services.click();
    await expect(page.locator('#mega-nav-panel-0')).toBeVisible();
    await expect(services).toHaveAttribute('aria-expanded', 'true');
    await guidance.click();
    await expect(page.locator('#mega-nav-panel-1')).toBeVisible();
    await expect(page.locator('#mega-nav-panel-1')).toHaveClass(/ggds-header__panel--switching/);
    await expect(page.locator('#mega-nav-panel-0')).toBeHidden();
    await expect(services).toHaveAttribute('aria-expanded', 'false');
    await expect(guidance).toHaveAttribute('aria-expanded', 'true');
  });

  test('Escape closes the mega menu and returns focus to its trigger', async ({ page }) => {
    await page.goto('/examples/header/3-mega-menu.html');
    const services = page.getByRole('button', { name: 'Services' });
    await services.click();
    await expect(page.locator('#mega-nav-panel-0')).toBeVisible();
    await page.locator('#mega-nav-panel-0').getByRole('link', { name: 'Passports' }).focus();
    await page.keyboard.press('Escape');
    await expect(page.locator('#mega-nav-panel-0')).toBeHidden();
    await expect(services).toBeFocused();
  });

  test('the header search panel takes focus and Escape returns it to the Search button', async ({ page }) => {
    await page.goto('/examples/header/3-mega-menu.html');
    const search = page.getByRole('button', { name: 'Search' });
    await search.click();
    await expect(page.locator('#mega-nav-search')).toBeVisible();
    await expect(page.locator('#mega-nav-search-input')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#mega-nav-search')).toBeHidden();
    await expect(search).toBeFocused();
  });

  test('the header menus close with Escape, from outside and when Search opens', async ({ page }) => {
    await page.goto('/examples/header/2-signed-in.html');
    const account = page.locator('.ggds-header__menu-trigger');
    const signOut = page.getByRole('link', { name: 'Sign out' });
    await account.click();
    await signOut.focus();
    await page.keyboard.press('Escape');
    await expect(signOut).toBeHidden();
    await expect(account).toBeFocused();
    await account.click();
    await expect(signOut).toBeVisible();
    await page.mouse.click(20, 700);
    await expect(signOut).toBeHidden();
    await account.click();
    await expect(signOut).toBeVisible();
    await page.getByRole('button', { name: 'Search' }).press('Space');
    await expect(page.locator('#signed-in-nav-search')).toBeVisible();
    await expect(signOut).toBeHidden();
    await account.click();
    await expect(signOut).toBeVisible();
    await expect(page.locator('#signed-in-nav-search')).toBeHidden();
  });
});

test.describe('header on a phone', () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test('on a phone a section drills down, Back returns, and Tab stays inside the open menu', async ({ page }) => {
    await page.goto('/examples/header/3-mega-menu.html');
    const menu = page.locator('.ggds-header__menu-button');
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    const services = page.getByRole('button', { name: 'Services' });
    await services.click();
    await expect(page.locator('#mega-nav-panel-0')).toBeVisible();
    const back = page.getByRole('button', { name: 'Back' });
    await expect(back).toBeFocused();
    await back.click();
    await expect(page.locator('#mega-nav-panel-0')).toBeHidden();
    await expect(services).toBeFocused();
    await page.getByRole('link', { name: 'News' }).focus();
    await page.keyboard.press('Tab');
    await expect(menu).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('link', { name: 'News' })).toBeFocused();
  });
});

test.describe('header scrolled edge', () => {
  test('the header gains its scrolled edge once the page scrolls', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/examples/header/1-default.html');
    const header = page.locator('.ggds-header');
    await expect(header).not.toHaveClass(/ggds-header--scrolled/);
    await page.evaluate(() => {
      const spacer = document.createElement('div');
      spacer.style.height = '200vh';
      document.body.append(spacer);
    });
    await page.evaluate(() => window.scrollTo(0, 5));
    await expect(header).toHaveClass(/ggds-header--scrolled/);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(header).not.toHaveClass(/ggds-header--scrolled/);
  });
});

test.describe('step by step guide', () => {
  test('Show all steps opens every step and flips its label', async ({ page }) => {
    await page.goto('/examples/steps/3-guide.html');
    await expect(page.locator('.ggds-steps__details')).toHaveCount(5);
    const show = page.getByRole('button', { name: 'Show all steps' });
    await show.click();
    await expect(page.locator('.ggds-steps__details[open]')).toHaveCount(5);
    const hide = page.getByRole('button', { name: 'Hide all steps' });
    await expect(hide).toHaveAttribute('aria-expanded', 'true');
    await hide.click();
    await expect(page.locator('.ggds-steps__details[open]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Show all steps' })).toBeVisible();
  });
});

test.describe('step by step without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('each step of the guide opens on its own without JavaScript', async ({ page }) => {
    await page.goto('/examples/steps/3-guide.html');
    await expect(page.locator('[data-ggds-steps-toggle]')).toBeHidden();
    const bodies = page.locator('.ggds-steps__body');
    await expect(bodies.first()).toBeVisible();
    const summaries = page.locator('.ggds-steps__summary');
    for (let index = 1; index < 5; index++) {
      await expect(page.locator('.ggds-steps__details').nth(index)).not.toHaveAttribute('open', '');
      await summaries.nth(index).click();
      await expect(bodies.nth(index)).toBeVisible();
    }
  });
});

test.describe('file upload', () => {
  test('file upload: the drop zone is a labelled button that opens the file chooser', async ({ page }) => {
    await page.goto('/examples/field/5-file-upload.html');
    await expect(page.getByLabel('Upload a photo or document (optional)')).toHaveAttribute('type', 'file');
    await expect(page.locator('.ggds-file-upload__zone')).toContainText('choose files');
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.locator('.ggds-file-upload__zone').click(),
    ]);
    await chooser.setFiles([]);
  });

  test('file upload: chosen files are listed with their name, size and a Remove button that names the file', async ({ page }) => {
    await page.goto('/examples/field/5-file-upload.html');
    await page.locator('.ggds-file-upload__input').setInputFiles(
      { name: 'passport-photo.pdf', mimeType: 'application/pdf', buffer: Buffer.from('a'.repeat(2048)) },
    );
    const rows = page.locator('.ggds-file-upload__row');
    await expect(rows).toHaveCount(1);
    await expect(rows.nth(0).locator('.ggds-file-upload__name')).toHaveText('passport-photo.pdf');
    await expect(rows.nth(0).locator('.ggds-file-upload__size')).not.toBeEmpty();
    await expect(rows.nth(0).getByRole('button')).toHaveAccessibleName('Remove passport-photo.pdf');
    await rows.nth(0).getByRole('button').click();
    await expect(rows).toHaveCount(0);
  });
});

test.describe('file upload without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('file upload: without JavaScript the native file input is labelled and usable', async ({ page }) => {
    await page.goto('/examples/field/5-file-upload.html');
    const input = page.getByLabel('Upload a photo or document (optional)');
    await expect(input).toHaveAttribute('type', 'file');
    await expect(input).toBeVisible();
    await input.setInputFiles({ name: 'evidence.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x'.repeat(100)) });
    expect(await input.evaluate((el) => (el as HTMLInputElement).files?.length ?? 0)).toBe(1);
  });
});
