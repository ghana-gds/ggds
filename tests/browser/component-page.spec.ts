// A component page (0.6.2): the name, what it is for and its facts in words (no badges), then the first example and
// its code, then Accessibility, before the rest of the guidance; the Phone or desktop switch above each example; and
// "Where it's used", the patterns that use the component.
import { expect, test } from '@playwright/test';

test('the first example and its code come before the guidance, with Accessibility first of the guidance', async ({ page }) => {
  await page.goto('/components/button.html');
  const top = (s: string) => page.locator(s).first().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const example = await top('#ex-1-variants');
  const code = await top('.docs-example__code pre');
  const access = await top('#accessibility');
  const when = await top('#when-to-use');
  expect(example).toBeLessThan(code);
  expect(code).toBeLessThan(access);
  expect(access).toBeLessThan(when);
  await expect(page.locator('.docs-example__code').first()).toHaveAttribute('open', '');
  await expect(page.locator('.docs-compfacts')).toContainText('0 of 8 done');
  // No status badges at the top: the facts say it in words. (The results of the checks by people, further down, are
  // tags in a table, which is what tags are for.)
  const badgesBeforeExample = await page.locator('main .ggds-tag').evaluateAll((tags) => {
    const example = document.getElementById('ex-1-variants')!;
    return tags.filter((t) => t.compareDocumentPosition(example) & Node.DOCUMENT_POSITION_FOLLOWING).length;
  });
  expect(badgesBeforeExample).toBe(0);
});

test('Phone or desktop: the switch shows the example 390 px wide, and back', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, 'the switch is for wider screens; on a phone the example is already narrow');
  await page.goto('/components/button.html');
  const group = page.getByRole('group', { name: 'Width of “Button variants”' });
  const frame = page.locator('#ex-1-variants ~ iframe').first();
  await expect(group).toBeVisible();
  await group.getByRole('button', { name: 'Phone, 390 px' }).click();
  await expect(group.getByRole('button', { name: 'Phone, 390 px' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => frame.evaluate((el) => el.getBoundingClientRect().width)).toBe(390);
  await group.getByRole('button', { name: 'Desktop' }).click();
  await expect.poll(() => frame.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(390);
});

test('"Where it\'s used" links to the step of each pattern that uses the component', async ({ page }) => {
  await page.goto('/components/button.html');
  // A strip of small screens since stage 9 (tests/browser/guides.spec.ts); each item's link goes to the step.
  const list = page.locator('#used-in ~ .docs-journey');
  expect(await list.locator('.docs-journey__item').count()).toBeGreaterThan(5);
  const href = await list.locator('.docs-journey__link').first().getAttribute('href');
  expect(href).toMatch(/^\.\.\/patterns\/[a-z-]+\.html#ex-[a-z0-9-]+$/);
  await page.goto(`/components/${href}`);
  const id = href!.split('#')[1]!;
  await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
});

// Long sections fold on phones (0.6.2): "Classes and states" and "Accessibility tests" are closed there, with their
// headings still above them; a link to one opens it; on wider screens, and without JavaScript, they are open.
test('on a phone the long sections fold, and a link to one opens it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components/button.html');
  const tests = page.locator('#accessibility-tests + .docs-fold');
  await expect(page.locator('#classes + .docs-fold')).not.toHaveAttribute('open', '');
  await expect(tests).not.toHaveAttribute('open', '');
  await expect(page.getByRole('heading', { name: 'Accessibility tests' })).toBeVisible();
  await tests.locator('summary').click();
  await expect(tests).toHaveAttribute('open', '');
  await expect(tests.locator('summary')).toContainText('Hide the');
  await page.goto('/components/button.html#accessibility-tests');
  await expect(tests).toHaveAttribute('open', '');
  await expect(page.locator('#classes + .docs-fold')).not.toHaveAttribute('open', '');
  await page.goto('/components/button.html');
  await page.locator('.docs-compfacts').getByRole('link', { name: '0 of 8 done' }).click();
  await expect(tests).toHaveAttribute('open', '');
});

test('on wider screens the long sections are open, with no fold to open', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/components/button.html');
  for (const id of ['classes', 'accessibility-tests']) {
    await expect(page.locator(`#${id} + .docs-fold`)).toHaveAttribute('open', '');
    await expect(page.locator(`#${id} + .docs-fold > summary`)).toBeHidden();
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the long sections are open on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/components/button.html');
    await expect(page.locator('.docs-fold[open]')).toHaveCount(2);
  });
});

test('Wrap lines wraps every code block, and the choice carries to the next page', async ({ page }) => {
  await page.goto('/components/button.html');
  const wrap = page.getByRole('button', { name: 'Wrap lines in all code examples' }).first();
  const pre = page.locator('pre.docs-code').first();
  await expect(wrap).toHaveAttribute('aria-pressed', 'false');
  await expect(pre).toHaveCSS('white-space', 'pre');
  await wrap.click();
  await expect(wrap).toHaveAttribute('aria-pressed', 'true');
  await expect(pre).toHaveCSS('white-space', 'pre-wrap');
  await expect(page.locator('.docs-wrapbtn[aria-pressed="false"]')).toHaveCount(0);
  await page.goto('/components/field.html');
  await expect(page.locator('pre.docs-code').first()).toHaveCSS('white-space', 'pre-wrap');
  await page.getByRole('button', { name: 'Wrap lines in all code examples' }).first().click();
  await expect(page.locator('pre.docs-code').first()).toHaveCSS('white-space', 'pre');
});

test('in Windows contrast themes, the pressed width and code switches still look pressed', async ({ page, browserName }, info) => {
  test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'forced colours are emulated in Chromium; the width switch shows on wide screens');
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/components/button.html');
  const look = (sel: string) => page.locator(sel).first().evaluate((el) => { const s = getComputedStyle(el); return `${s.backgroundColor} ${s.color}`; });
  for (const [on, off] of [['.docs-viewsw__button[aria-pressed="true"]', '.docs-viewsw__button[aria-pressed="false"]'], ['.docs-codeblock__bar:not([hidden]) .docs-switch__button[aria-pressed="true"]', '.docs-codeblock__bar:not([hidden]) .docs-switch__button[aria-pressed="false"]']]) {
    await expect(page.locator(on).first()).toBeVisible();
    expect(await look(on), on).not.toBe(await look(off));
    // The pressed one keeps its text readable: its colours are a pair, not one solid block.
    const [bg, fg] = await page.locator(on).first().evaluate((el) => { const s = getComputedStyle(el); return [s.backgroundColor, s.color]; });
    expect(bg).not.toBe(fg);
  }
});

// Each example frame is as tall as its example (0.6.2): the build measures every example on a phone and on a computer
// (docs/measure-frames.mjs), so the whole example shows, with nothing cut off, and the page does not move as it loads.
for (const [width, height] of [[390, 844], [1440, 900]]) test.describe(`at ${width} px`, () => {
test.use({ viewport: { width, height } });
for (const name of ['button', 'field', 'summary-list', 'table']) {
  test(`${name}: every example frame shows all of its example`, async ({ page }) => {
    await page.goto(`/components/${name}.html`);
    const frames = page.locator('iframe.docs-frame');
    const count = await frames.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const frame = frames.nth(i);
      await frame.scrollIntoViewIfNeeded();
      await expect.poll(() => frame.evaluate((f: HTMLIFrameElement) => f.contentDocument?.readyState === 'complete' && f.contentDocument.URL !== 'about:blank')).toBe(true);
      // A frame may grow (docs/docs.js) where fonts draw an example taller than where it was measured
      // (docs/measure-frames.mjs, on a Mac; CI runs on Linux): what matters is that the whole example shows.
      const src = await frame.getAttribute('src');
      await expect.poll(() => frame.evaluate((f: HTMLIFrameElement) => f.contentDocument!.documentElement.scrollHeight - f.clientHeight), { message: `${src}: the example is taller than its frame` }).toBeLessThanOrEqual(1);
    }
  });

  test(`${name}: the page does not move as the examples load`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'layout-shift entries are Chromium only');
    await page.route(/\.(js|json)$/, async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
    await page.addInitScript(() => {
      (window as unknown as { cls: number }).cls = 0;
      new PerformanceObserver((list) => { for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(`/components/${name}.html`);
    await page.waitForTimeout(4000);
    expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBe(0);
  });
}
});

test('on a wide screen the side menu stays in view as the page scrolls, and opens at the page\'s own link', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop' && info.project.name !== 'firefox', 'the side menu is beside the page only on wide screens');
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ['/components/button.html', '/get-started/developers.html']) {
    await page.goto(path);
    const nav = page.locator('.docs-layout > .docs-sidenav');
    await page.evaluate(() => window.scrollTo(0, 2500));
    await expect.poll(() => nav.evaluate((n) => Math.round(n.getBoundingClientRect().top))).toBe(24);
    // Its own link is inside the menu's visible part, and the menu's last link can be scrolled to.
    const box = await nav.boundingBox();
    const here = await nav.locator('[aria-current="page"]').boundingBox();
    expect(here!.y).toBeGreaterThanOrEqual(box!.y);
    expect(here!.y + here!.height).toBeLessThanOrEqual(box!.y + box!.height);
    const last = nav.locator('a').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
  }
});
