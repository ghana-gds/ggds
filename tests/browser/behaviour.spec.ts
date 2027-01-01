// Progressive enhancement: the menu, the error summary, and everything still usable without JavaScript.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { EXAMPLE_SITES, NO_EXAMPLE_SITES, PAGES } from './pages';

// Whether the browser plays scroll-driven animations (Chrome and Safari do; Firefox did not yet in 2026). Without
// them GGDS's scroll effects are still and finished, and the tests check that instead.
const scrollTimelines = (page: Page) => page.evaluate(() => CSS.supports('animation-timeline: view()'));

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

test('error summary takes focus on load', async ({ page }) => {
  await page.goto('/examples/error-summary/1-form-with-errors.html');
  await expect(page.locator('[data-ggds-module="error-summary"]')).toBeFocused();
});

// A page builder's filter, "load more" or pop-up adds parts after auto.js has run: ggds:init says so (#8).
test('content added later is enhanced when the page sends ggds:init, and nothing is enhanced twice', async ({ page }) => {
  await page.goto('/examples/character-count/1-default.html');
  const first = page.locator('[data-ggds-module="character-count"]');
  await expect(first).toHaveAttribute('data-ggds-ready', 'true');
  const html = await page.evaluate(async () => (await (await fetch(location.href)).text()).match(/<div class="ggds-field ggds-character-count"[\s\S]*?<\/textarea>[\s\S]*?<\/div>/)![0]);
  const add = (id: string, from: 'part' | 'inside' | 'document') => page.evaluate(({ html, id, from }) => {
    const box = document.createElement('div');
    box.id = id;
    box.innerHTML = html;
    document.querySelector('main')!.append(box);
    const target = from === 'document' ? document : from === 'part' ? box.firstElementChild! : box;
    const before = box.querySelector('[data-ggds-ready]') !== null;
    target.dispatchEvent(new CustomEvent('ggds:init', { bubbles: true }));
    return before;
  }, { html, id, from });
  for (const from of ['part', 'inside', 'document'] as const) {
    expect(await add(`added-${from}`, from)).toBe(false);
    await expect(page.locator(`#added-${from} [data-ggds-module="character-count"]`)).toHaveAttribute('data-ggds-ready', 'true');
  }
  await page.locator('#added-part textarea').fill('Hello');
  await expect(page.locator('#added-part .ggds-character-count__status')).toContainText('495');
  // The one that was there counts once: one status for screen readers, not one for each event.
  expect(await first.first().locator('[aria-live], [role="status"]').count()).toBe(1);
});

// The focus ring is a gold outline and a dark band (a box-shadow) between it and the part, so it shows on any
// background (WCAG 1.4.11). A component that draws something else with a box-shadow, such as the line under the
// current page's link, must draw the band too, or focus is a gold line on white at 1.6:1. Cards are the exception
// by design: the whole card takes the ring, not its link.
test('every focused part of every component example keeps the dark band of its focus ring (1.4.11)', async ({ page, browserName }) => {
  test.setTimeout(240_000);
  // Known gap, not yet fixed: WebKit draws no box-shadow on a native radio, checkbox or select, so on an iPhone or
  // iPad they show the gold outline alone. Fixing it means drawing those controls ourselves.
  const nativeControl = browserName === 'webkit' ? 'input[type="radio"], input[type="checkbox"], select' : '';
  const examples = PAGES.filter((p) => p.startsWith('/examples/') && !p.startsWith('/examples/patterns/') && !p.includes('/links/'));
  const missing: string[] = [];
  for (const path of examples) {
    await page.goto(path);
    // On a phone the header's sections are behind the menu button: open it, so its links are checked too.
    const menu = page.locator('.ggds-header__menu-button:visible');
    if (await menu.count()) await menu.first().click();
    for (const part of await page.evaluate((skip) => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--ggds-color-focus-halo)';
      document.body.append(probe);
      const halo = getComputedStyle(probe).color;
      probe.remove();
      const found: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, summary, [tabindex="0"]')) {
        if (!el.checkVisibility() || el.closest('.ggds-card') || (skip && el.matches(skip))) continue;
        el.focus({ focusVisible: true } as FocusOptions);
        if (document.activeElement !== el || !el.matches(':focus-visible')) continue;
        // A search box's input: the box draws the ring and band round the whole field (search.css).
        const ringed = el.matches('.ggds-search__input') ? el.closest('.ggds-search')! : el;
        if (!getComputedStyle(ringed).boxShadow.includes(halo)) found.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')}${el.hasAttribute('aria-current') ? '[aria-current]' : ''}`);
      }
      return [...new Set(found)];
    }, nativeControl)) missing.push(`${path}: ${part}`);
  }
  expect(missing).toEqual([]);
});

test('a search box: focus draws one ring and band round the whole box, and nothing on the input or the button\'s edge', async ({ page }) => {
  await page.goto('/examples/search/1-default.html');
  const input = page.locator('.ggds-search__input').first();
  const box = page.locator('.ggds-search').first();
  await input.focus();
  const halo = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--ggds-color-focus-halo)';
    document.body.append(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  });
  expect(await box.evaluate((el) => getComputedStyle(el).boxShadow)).toContain(halo);
  expect(await input.evaluate((el) => getComputedStyle(el).boxShadow)).toBe('none');
});

test('the header: a current Search link keeps the dark focus band too (1.4.11)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/examples/header/1-default.html');
  const search = page.locator('.ggds-header__search').first();
  await search.evaluate((el) => el.setAttribute('aria-current', 'page'));
  const shadow = await search.evaluate((el: HTMLElement) => {
    el.focus({ focusVisible: true } as FocusOptions);
    return getComputedStyle(el).boxShadow;
  });
  expect(shadow).toMatch(/0px 0px 0px 2px/);
  expect(shadow).toMatch(/inset/);
});

test('tab links: the row that scrolls sideways leaves room for the focus ring (2.4.7)', async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/examples/tab-links/1-default.html');
    const before = await page.locator('.ggds-tab-links__link').first().boundingBox();
    for (const link of await page.locator('.ggds-tab-links__link').all()) {
      const room = await link.evaluate((el: HTMLElement) => {
        el.focus({ focusVisible: true } as FocusOptions);
        const s = getComputedStyle(el);
        const ring = parseFloat(s.outlineWidth) + parseFloat(s.outlineOffset);
        const row = el.closest('.ggds-tab-links__list')!.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        return { ring, top: box.top - row.top, bottom: row.bottom - box.bottom };
      });
      expect(room.top, `${width}px`).toBeGreaterThanOrEqual(room.ring);
      expect(room.bottom, `${width}px`).toBeGreaterThanOrEqual(room.ring);
    }
    // Focusing the last link scrolled the row sideways, and Firefox restores that scroll on reload (in CI, not always
    // locally): put it back first, so the check is of the layout, not of where the row was left.
    await page.locator('.ggds-tab-links__list').first().evaluate((el) => { el.scrollLeft = 0; (document.activeElement as HTMLElement | null)?.blur(); });
    await page.reload();
    expect(await page.locator('.ggds-tab-links__link').first().boundingBox(), 'the links have not moved').toEqual(before);
  }
});

// A fieldset's legend is drawn on its border, and Safari keeps it there in a flex column, so a card goes round
// the fieldset, never on it.
test('a group of questions in a card: the question is inside the card, with the column\'s gap under it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/examples/card/5-questions.html');
  const box = await page.evaluate(() => {
    const card = document.querySelector('.ggds-card')!.getBoundingClientRect();
    const legend = document.querySelector('legend')!.getBoundingClientRect();
    const label = document.querySelector('.ggds-label')!.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(document.querySelector('fieldset')!).rowGap);
    return { inside: legend.top - card.top, under: label.top - legend.bottom, gap };
  });
  expect(box.inside, 'the question sits inside the card, below its top line').toBeGreaterThan(8);
  expect(box.under, 'the column\'s gap and the legend\'s own space under it').toBeGreaterThanOrEqual(box.gap);
});

// From Aikins Laryea's ghana-gds/ggds#53.
test('the current link keeps the dark focus band (1.4.11)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const [path, link] of [['header/1-default', '.ggds-header__link'], ['tab-links/1-default', '.ggds-tab-links__link']] as const) {
    await page.goto(`/examples/${path}.html`);
    const ring = (selector: string) => page.locator(selector).first().evaluate((el: HTMLElement) => {
      el.focus({ focusVisible: true } as FocusOptions);
      return getComputedStyle(el).boxShadow;
    });
    const other = await ring(`${link}:not([aria-current])`);
    expect(other, path).not.toBe('none');
    expect(await ring(`${link}[aria-current]`), path).toContain(other);
  }
});

test('tab bar: labels never overlap in large text (1.4.4)', async ({ page }) => {
  for (const width of [320, 360, 412]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/examples/tab-bar/1-default.html');
    await expect(page.locator('.ggds-tab-bar__list')).toHaveCSS('overflow-x', 'auto');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    const labels = await page.locator('.ggds-tab-bar__link span').evaluateAll((spans) => spans.map((span) => {
      const range = document.createRange();
      range.selectNodeContents(span);
      const { left, right } = range.getBoundingClientRect();
      return { left, right };
    }));
    for (const [i, label] of labels.slice(1).entries()) expect(label.left, `label ${i + 2} at ${width}px`).toBeGreaterThan(labels[i]!.right);
    for (const link of await page.locator('.ggds-tab-bar__link').all()) {
      await link.focus();
      await expect(link).toBeInViewport();
    }
    const last = page.locator('.ggds-tab-bar__link').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 0.99 });
  }
});

test('progress: the bar shows in contrast themes', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/examples/progress/1-default.html');
  const bar = (await page.locator('.ggds-progress__bar').first().boundingBox())!;
  // The same size of piece from inside the bar, before and after the value's mark.
  const value = await page.locator('.ggds-progress__bar').first().evaluate((el: HTMLProgressElement) => el.value / el.max);
  const piece = (at: number) => page.screenshot({ clip: { x: Math.round(bar.x + bar.width * at), y: Math.round(bar.y) + 2, width: 20, height: 4 } });
  expect((await piece(value / 2)).equals(await piece((value + 1) / 2))).toBe(false);
});

test('meter: a partial value looks neither empty nor full in contrast themes', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/examples/meter/1-in-a-table.html');
  const meter = page.locator('.ggds-meter').last();
  const partial = await meter.screenshot();
  for (const end of ['min', 'max'] as const) {
    await meter.evaluate((el: HTMLMeterElement, end) => { el.value = el[end]; }, end);
    expect(partial.equals(await meter.screenshot()), end).toBe(false);
  }
});

test('timeline: the current stage looks different from the next stage in contrast themes', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/examples/timeline/1-what-happens-next.html');
  const marker = async (label: string) => {
    const stage = page.locator('.ggds-timeline__item').filter({ hasText: label }).first();
    const box = await stage.boundingBox();
    if (!box) throw new Error(`Missing timeline stage: ${label}`);
    // The marker occupies the first 20px, above the line joining it to the next stage.
    return page.screenshot({ clip: { x: Math.round(box.x), y: Math.round(box.y), width: 20, height: 20 } });
  };
  const current = await marker('Now:');
  expect(current.equals(await marker('Next:'))).toBe(false);
  expect(current.equals(await marker('Done:'))).toBe(false);
});

test('tab bar: the focus ring stays clear of the label', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/examples/tab-bar/1-default.html');
  const rings = await page.locator('.ggds-tab-bar__link').evaluateAll((links) => (links as HTMLElement[]).map((link) => {
    link.focus({ focusVisible: true } as FocusOptions);
    const range = document.createRange();
    range.selectNodeContents(link.querySelector('span')!);
    const style = getComputedStyle(link);
    return {
      room: range.getBoundingClientRect().left - link.getBoundingClientRect().left,
      depth: Number(style.boxShadow.match(/([\d.]+)px inset$/)?.[1] ?? 0),
      offset: parseFloat(style.outlineOffset),
    };
  }));
  for (const { room, depth, offset } of rings) {
    expect(offset).toBeLessThan(0); // inside the link, where the scrolling row does not cut it off
    expect(depth).toBeGreaterThan(0);
    expect(room).toBeGreaterThanOrEqual(depth);
  }
});

test('with JavaScript the header stays in view', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/examples/page/1-default.html');
  await expect(page.locator('.ggds-header__menu-button')).toBeVisible();
  await page.locator('.ggds-footer a').last().focus();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
  await expect(page.locator('.ggds-header')).toBeInViewport();
});

test('an error summary link with a % in it still reaches its field', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/examples/error-summary/1-form-with-errors.html');
  // An id with a % in it, linked as it is written: the link's hash is not valid percent-encoding.
  await page.evaluate(() => {
    const field = document.createElement('div');
    field.innerHTML = '<label class="ggds-label" for="rate%">Rate</label><input class="ggds-input" id="rate%" name="rate">';
    document.querySelector('form')!.append(field);
    const item = document.createElement('li');
    item.innerHTML = '<a href="#rate%">Enter the rate</a>';
    document.querySelector('.ggds-error-summary ul')!.append(item);
  });
  await page.locator('.ggds-error-summary').getByRole('link', { name: 'Enter the rate' }).click();
  await expect(page.locator('[id="rate%"]')).toBeFocused();
  expect(errors).toEqual([]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 375, height: 800 } });

  test('without JavaScript the header scrolls away (2.4.11)', async ({ page }) => {
    // 1280 by 1024 at 400% zoom, then the one-row header at 1280px: the rule holds at every width.
    for (const viewport of [{ width: 320, height: 256 }, { width: 1280, height: 400 }]) {
      await page.setViewportSize(viewport);
      await page.goto('/examples/page/1-default.html');
      await page.locator('.ggds-footer a').last().focus();
      await expect(page.locator('.ggds-header')).not.toBeInViewport();
    }
  });

  test('navigation is visible and the menu button is not', async ({ page }) => {
    await page.goto('/examples/header/1-default.html');
    await expect(page.locator('.ggds-header__nav a').first()).toBeVisible();
    await expect(page.locator('.ggds-header__menu-button')).toBeHidden();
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
    await expect(page.locator('.docs-icons__item:visible code')).toHaveText('id-card');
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
    expect(box.width).toBe('2px');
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
    await expect(page.getByRole('navigation', { name: 'Pages of results' }).getByRole('link', { name: 'Page 6' })).toHaveAttribute('href', '?q=licence&page=6');
  });
});

// WCAG 2.2.2 (Pause, Stop, Hide): anything that moves on its own stops within 5 seconds, so it needs no pause
// button. Scroll effects are not counted: they move only while people scroll, and only as far as they scroll.
// The hero drawing shows only on wide screens (it is hidden on phones), so this runs at desktop width.
test.describe('moving drawings', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  const onItsOwn = () => document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline);
  for (const [path, movesAtFirst] of [['/examples/hero/3-art.html', true], ['/index.html', false], ['/regions.html', false]] as const) {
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

test('character count reflects text restored by the Back button', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Chromium restores the text after the counter starts');
  await page.clock.install();
  await page.goto('/examples/character-count/1-default.html');
  const details = page.locator('#details');
  const answer = 'x'.repeat(503);
  await details.fill(answer);
  await page.goto('/examples/timeline/1-what-happens-next.html');
  await page.goBack();
  await expect(details).toHaveValue(answer);
  await expect(page.locator('.ggds-character-count__status')).toHaveText('You have 3 characters too many');
  await expect(details).toHaveClass(/ggds-character-count__textarea--over/);
  const live = page.locator('.ggds-character-count [aria-live="polite"]');
  await page.clock.runFor(1100);
  await expect(live).toBeEmpty();
  await details.fill(answer + 'x');
  await page.clock.runFor(1100);
  await expect(live).toHaveText('You have 4 characters too many');
});

test('a cached character count drops pending announcements on return', async ({ page }) => {
  await page.clock.install();
  await page.goto('/examples/character-count/1-default.html');
  const live = page.locator('.ggds-character-count [aria-live="polite"]');
  // Typing before the initial page finishes loading should still be announced.
  await page.locator('#details').fill('Draft');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow')));
  await page.clock.runFor(1100);
  await expect(live).toHaveText('You have 495 characters remaining');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(live).toHaveText('You have 495 characters remaining');
  await page.locator('#details').evaluate((el: HTMLTextAreaElement) => {
    el.value = 'Draft answer';
    el.dispatchEvent(new Event('input'));
    el.value = '';
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await page.clock.runFor(1100);
  await expect(page.locator('.ggds-character-count__status')).toHaveText('You have 500 characters remaining');
  await expect(live).toBeEmpty();
});

test.describe('character count without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('shows the limit as a hint', async ({ page }) => {
    await page.goto('/examples/character-count/1-default.html');
    await expect(page.locator('#details-info')).toBeVisible();
    await expect(page.locator('#details-info')).toHaveText('You can enter up to 500 characters');
  });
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

test('sheet: the link opens it from the bottom; Close, Escape and a tap above it close it, and focus goes back', async ({ page }) => {
  await page.goto('/examples/sheet/1-call-us.html');
  const opener = page.getByRole('link', { name: 'Call us' });
  const sheet = page.getByRole('dialog', { name: 'Call us' });
  await expect(sheet).toBeHidden();
  await expect(opener).toHaveAttribute('aria-haspopup', 'dialog');
  await opener.click();
  await expect(sheet).toBeVisible();
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
  // On a phone it sits on the bottom edge of the screen, the full width, once it has risen.
  await sheet.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  const box = (await sheet.boundingBox())!;
  const view = page.viewportSize()!;
  if (view.width < 768) {
    expect(Math.round(box.y + box.height)).toBe(view.height);
    expect(Math.round(box.width)).toBe(view.width);
  }
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toBeHidden();
  await opener.click();
  await expect(sheet).toBeVisible();
  await page.mouse.click(view.width / 2, 4); // above the sheet, on the darkened page
  await expect(sheet).toBeHidden();
  await expect(opener).toBeFocused();
  // A tap inside the sheet leaves it open.
  await opener.click();
  await page.getByText('Monday to Friday, 8am to 5pm.').click();
  await expect(sheet).toBeVisible();
});

test('app bar: on a phone it shows and stays at the top; from 48rem it is hidden', async ({ page }) => {
  await page.goto('/examples/app-bar/2-inner-page.html');
  const bar = page.locator('.ggds-app-bar');
  if ((page.viewportSize()?.width ?? 1440) < 768) {
    await expect(bar).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to Services' })).toBeVisible();
    for (const target of await page.locator('.ggds-app-bar__icon-button').all()) {
      const b = (await target.boundingBox())!;
      expect(b.width).toBeGreaterThanOrEqual(44);
      expect(b.height).toBeGreaterThanOrEqual(44);
    }
  } else {
    await expect(bar).toBeHidden();
  }
});

test('app frame: a page with a tab bar and no footer ends above the tab bar, on a phone', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1440) >= 768, 'the tab bar is phone-only');
  await page.goto('/examples/app-bar/2-inner-page.html');
  await page.evaluate(() => {
    document.body.classList.add('ggds-app');
    const long = document.createElement('div');
    long.style.height = '1500px';
    const last = Object.assign(document.createElement('p'), { id: 'last', textContent: 'The last line of the page' });
    const bar = document.createElement('nav');
    bar.className = 'ggds-tab-bar';
    bar.innerHTML = '<ul class="ggds-tab-bar__list"><li><a class="ggds-tab-bar__link" href="#">Home</a></li></ul>';
    document.body.append(long, last, bar);
  });
  // Scrolled to the end, the last line's bottom (in page coordinates) is at or above the tab bar's top.
  const { lastBottom, barTop } = await page.evaluate(() => {
    const end = document.documentElement.scrollHeight;
    const l = document.getElementById('last')!.getBoundingClientRect();
    const b = document.querySelector('.ggds-tab-bar')!.getBoundingClientRect();
    return { lastBottom: l.bottom + window.scrollY, barTop: end - b.height };
  });
  expect(lastBottom).toBeLessThanOrEqual(barTop + 0.5);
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

// Scroll effects (motion.css): played by the scroll position, and still for anyone who asks for less motion.
test('scroll effects: still and fully visible for people who ask for less motion, and play as people scroll otherwise', async ({ page }) => {
  const opacity = (sel: string) => page.locator(sel).first().evaluate((el) => Number(getComputedStyle(el).opacity));
  const animation = (sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).animationName);
  const last = '.ggds-scene__part--5';

  // Less motion: nothing animates, nothing is pinned, everything is there.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/examples/motion/2-scene.html');
  expect(await animation(last)).toBe('none');
  expect(await opacity(last)).toBe(1);
  const still = await page.locator('.ggds-scene').evaluate((el) => el.getBoundingClientRect().height);
  expect(still).toBeLessThan(page.viewportSize()!.height * 1.5);

  // Otherwise: on a screen tall enough, the scene is pinned and its parts arrive in order as people scroll.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/examples/motion/2-scene.html');
  if (!await scrollTimelines(page)) {
    // A browser without scroll-driven animations: the same still, finished scene as with less motion.
    expect(await animation(last)).toBe('none');
    expect(await opacity(last)).toBe(1);
    expect(await page.locator('.ggds-scene').evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(800 * 1.5);
    return;
  }
  expect(await animation(last)).not.toBe('none');
  const pinned = await page.locator('.ggds-scene').evaluate((el) => el.getBoundingClientRect().height);
  expect(pinned).toBeGreaterThan(800 * 2);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('.ggds-scene')!.getBoundingClientRect().top + window.scrollY));
  await expect.poll(() => opacity(last)).toBeLessThan(0.5);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => opacity(last)).toBe(1);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });

  test('a focused element scrolls clear of the tab bar, and of the action bar above it (2.4.11)', async ({ page }) => {
    // From Emmanuel Kuebu's ghana-gds/ggds#7, with the action bar added for 0.7.0's app frame.
    const covered = () => page.evaluate(() => {
      const bars = [...document.querySelectorAll('.ggds-tab-bar, .ggds-action-bar')].map((b) => b.getBoundingClientRect().height);
      return { padding: parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0, bars: bars.reduce((a, b) => a + b, 0) };
    });
    await page.goto('/examples/tab-bar/1-default.html');
    let { padding, bars } = await covered();
    expect(bars).toBeGreaterThan(0);
    expect(padding).toBeGreaterThanOrEqual(bars);
    await page.goto('/examples/action-bar/1-default.html');
    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<nav class="ggds-tab-bar" aria-label="Quick links"><ul class="ggds-tab-bar__list"><li><a class="ggds-tab-bar__link" href="#"><span>Home</span></a></li></ul></nav>'));
    ({ padding, bars } = await covered());
    expect(padding).toBeGreaterThanOrEqual(bars);
  });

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

  test('a stacked table with a cell that spans rows still names each cell after its own column', async ({ page }) => {
    await page.goto('/examples/table/2-stacked-table.html');
    await page.evaluate(async () => {
      const table = document.createElement('table');
      table.className = 'ggds-table ggds-table--stack';
      table.id = 'offices';
      table.innerHTML = `<thead><tr><th scope="col">Region</th><th scope="col">Office</th><th scope="col">Phone</th></tr></thead>
        <tbody>
          <tr><th scope="row" rowspan="2">Greater Accra</th><td>Accra</td><td rowspan="2">030 000 0000</td></tr>
          <tr><td>Tema</td></tr>
          <tr><th scope="row">Ashanti</th><td>Kumasi</td><td>030 000 0001</td></tr>
        </tbody>`;
      document.querySelector('main')!.append(table);
      const ggds: { initAll: () => void } = await import(new URL('../../assets/js/index.js', location.href).href);
      ggds.initAll();
    });
    const label = (text: string) => page.locator('#offices td', { hasText: text });
    await expect(page.locator('#offices')).toHaveAttribute('data-ggds-stacked', '');
    await expect(label('Accra').first()).toHaveAttribute('data-label', 'Office');
    await expect(label('Tema')).toHaveAttribute('data-label', 'Office');
    await expect(label('Kumasi')).toHaveAttribute('data-label', 'Office');
    await expect(label('030 000 0001')).toHaveAttribute('data-label', 'Phone');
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
