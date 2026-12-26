// The website builder (builder.html), in a real browser under the strict Content Security Policy. Someone goes
// through the six steps:
// - chooses their kind of institution and gets its services;
// - writes their own service and its page, and sees it in the preview;
// - gets the GGDS error summary for anything missing in a step;
// - checks every answer, and changes one with its Change link;
// - downloads their website in the way that suits them: a zip for their IT team with a handover, or a WordPress
//   import.
// What they type is kept on their device until they remove it, and the settings file fills the form again. On
// phones the preview and a step's optional parts are folded. (The zip itself is compared with the 0.6.1 builder's in
// builder-zip.spec.ts.)
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { readZip } from '../../docs/zip.mjs';

// WebKit (Safari) reports a refused stylesheet for every <select>, from its own built-in styling of the control,
// even on a page with nothing but a <select> (checked in December 2026, WebKit 27.2). Only that report is ignored:
// one whose line in the page holds a <select>. Any other inline style is still a failure.
const SAFARI_SELECT = /^Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear/;
const watchCsp = (page: Page) => {
  const csp: string[] = [];
  const html = new Map<string, Promise<string[]>>();
  page.on('response', (r) => { if (r.request().resourceType() === 'document') html.set(r.url(), r.text().then((t) => t.split('\n'), () => [])); });
  page.on('console', async (m) => {
    if (!/Content Security Policy|Refused to/i.test(m.text())) return;
    const { url, lineNumber } = m.location(); // counted from 0
    if (SAFARI_SELECT.test(m.text()) && (await html.get(url))?.[lineNumber]?.includes('<select')) return;
    csp.push(m.text());
  });
  page.on('pageerror', (e) => csp.push(`page error: ${e.message}`));
  return csp;
};
const step = (page: Page, n: number) => page.locator(`[data-step="${n}"]`);
const next = (page: Page, n: number) => step(page, n).getByRole('button', { name: 'Continue' }).click();
const CHECK = 4;
const GET = 5;
/** The preview: beside the form on wide screens, behind "Preview your website" on phones. */
async function openPreview(page: Page) {
  const pv = page.locator('#wb-pv');
  if (!(await pv.evaluate((d: HTMLDetailsElement) => d.open))) await pv.locator(':scope > summary').click();
}

/** Step 1, filled in: a district assembly. */
async function who(page: Page) {
  await page.getByLabel('District assembly').check();
  await page.locator('#wb-name').fill('Tamale Metropolitan Assembly');
  await page.locator('#wb-short').fill('tama');
  await page.locator('#wb-purpose').fill('We plan, build and look after Tamale.');
  await page.locator('#wb-host').fill('www.tama.gov.gh');
}

test('without JavaScript, the page says so and offers the example download', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/builder.html');
  await expect(page.locator('[data-wb-fallback]')).toBeVisible();
  await expect(page.locator('[data-wb]')).toBeHidden();
  await expect(page.locator('[data-wb-fallback] a[download]')).toHaveAttribute('href', /downloads\/ggds-agency-starter-.*\.zip$/);
  await context.close();
});

test('each step is checked before the next: the error summary, focused, linking to each field', async ({ page }) => {
  const csp = watchCsp(page);
  await page.goto('/builder.html');
  await expect(step(page, 0)).toBeVisible();
  await expect(step(page, 1)).toBeHidden();
  await next(page, 0);
  const summary = page.locator('#wb-errors');
  await expect(summary).toBeFocused();
  await expect(page).toHaveTitle(/^Error: /);
  await expect(summary.getByRole('link')).toHaveText(["Enter your institution's name", "Enter your institution's initials", "Enter your website's address"]);
  await summary.getByRole('link', { name: "Enter your website's address" }).click();
  await expect(page.locator('#wb-host')).toBeFocused();
  await expect(page.locator('#wb-host')).toHaveAttribute('aria-invalid', 'true');
  await who(page);
  await next(page, 0);
  await expect(step(page, 1)).toBeVisible();
  await expect(page.locator('#wb-errors')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Step 2 of 6: What people come to do' })).toBeFocused();
  expect(csp).toEqual([]);
});

test('an institution known to GGDS fills in its name, initials and colour', async ({ page }) => {
  await page.goto('/builder.html');
  await page.locator('#wb-known').selectOption('nca');
  await expect(page.locator('#wb-name')).toHaveValue('National Communications Authority');
  await expect(page.locator('#wb-short')).toHaveValue('NCA');
  await expect(page.locator('#wb-theme')).toHaveValue('nca');
  await expect(page.locator('#wb-preview .ggds-header__name')).toHaveText('National Communications Authority');
});

test('from kind of institution to website: their own services and words, in the preview and in the zip', async ({ page }) => {
  const csp = watchCsp(page);
  await page.goto('/builder.html');
  await openPreview(page);
  await who(page);
  const preview = page.locator('#wb-preview');
  await expect(preview.locator('.ggds-header__name')).toHaveText('Tamale Metropolitan Assembly');
  await expect(preview.locator('.ggds-hero__task').first()).toHaveText('Apply for a building permit');
  await next(page, 0);

  // Step 2: the assembly's services; change one, add their own and write its page.
  await expect(page.locator('#wb-svc-0-title')).toHaveValue('Apply for a building permit');
  await page.locator('#wb-question').fill('What do you need from the assembly today?');
  await page.getByRole('button', { name: 'Add a service' }).click();
  await expect(page.locator('#wb-svc-4-title')).toBeFocused();
  await page.locator('#wb-svc-4-title').fill('Get a market stall');
  await page.locator('#wb-svc-4-summary').fill('In Aboabo and the central market.');
  await page.locator('#wb-svc-4-task').check();
  await step(page, 1).locator('[data-preview-service="4"] summary').click();
  await page.locator('#wb-svc-4-need').fill('your Ghana Card\nyour business name');
  await expect(page.locator('#wb-preview-page')).toHaveValue('get-a-market-stall.html');
  await expect(preview.locator('.ggds-main p').filter({ hasText: 'Get a market stall' }).first()).toBeVisible();
  await expect(preview.getByText('your business name')).toBeVisible();
  // One service at most has the online application.
  await page.locator('#wb-svc-4-online').check();
  await expect(page.locator('#wb-svc-0-online')).not.toBeChecked();
  await page.locator('#wb-svc-4-online').uncheck();
  await page.locator('#wb-svc-0-online').check();
  await next(page, 1);

  // Step 3: no jobs; about us in their words.
  await page.locator('#wb-part-jobs').uncheck();
  await page.locator('#wb-about-who').fill('The metropolitan chief executive leads the assembly.');
  await next(page, 2);

  // Step 4: contact details and their own colour.
  await page.locator('#wb-phone').fill('0372 022 000');
  await page.locator('#wb-email').fill('info@tama.gov.gh');
  await page.locator('#wb-office1-lines').fill('Assembly Hall\nTamale\nNT-000-0001');
  await page.locator('#wb-theme').selectOption('custom');
  await page.locator('#wb-colour').fill('#7a1fa2');
  // The default colour passes too: wait for the one typed.
  await expect(page.locator('#wb-colour-status')).toContainText('#7a1fa2 passes every contrast check');
  await expect.poll(() => preview.evaluate((el) => el.style.getPropertyValue('--ggds-color-institution'))).toBe('#7a1fa2');
  // Their colour shows in the preview's header.
  await expect.poll(() => preview.locator('.ggds-header').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(122, 31, 162)');
  await next(page, 3);

  // Step 5: every answer, to check.
  await expect(page.getByRole('heading', { name: 'Step 5 of 6: Check your answers' })).toBeFocused();
  await expect(page.locator('#wb-check')).toContainText('Tamale Metropolitan Assembly');
  await expect(page.locator('#wb-check')).toContainText('Get a market stall');
  await next(page, CHECK);

  // Step 6: the words still the example's, then the zip for their IT team.
  await expect(page.locator('#wb-examples')).toBeVisible();
  await expect(page.locator('#wb-examples-list')).toContainText('Business operating permit: the whole page');
  await expect(page.locator('#wb-examples-list')).not.toContainText('Homepage');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my website' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('tama-website.zip');
  await expect(page.locator('#wb-done')).toBeFocused();
  await expect(page.locator('#wb-next')).toContainText('HANDOVER.md');

  const zip = readZip(new Uint8Array(readFileSync(await file.path())));
  const text = (f: string) => new TextDecoder().decode(zip[`tama-website/${f}`]);
  for (const f of ['index.html', 'get-a-market-stall.html', 'apply-for-a-building-permit.html', 'apply.html', 'ggds/ggds.min.css', 'assets/theme.css', '.htaccess', 'HANDOVER.md', 'ggds-site.json', 'README.md']) {
    expect(zip[`tama-website/${f}`], f).toBeTruthy();
  }
  expect(zip['tama-website/jobs.html']).toBeUndefined();
  expect(text('index.html')).toContain('What do you need from the assembly today?');
  expect(text('index.html')).toContain('href="get-a-market-stall.html">Get a market stall</a>');
  expect(text('get-a-market-stall.html')).toContain('<li>your Ghana Card</li><li>your business name</li>');
  expect(text('about.html')).toContain('The metropolitan chief executive leads the assembly.');
  expect(text('apply.html')).toContain('Which building permit do you need?');
  expect(text('HANDOVER.md')).toContain('www.tama.gov.gh');
  const saved = JSON.parse(text('ggds-site.json'));
  expect(saved).toMatchObject({ kind: 'assembly', name: 'Tamale Metropolitan Assembly', short: 'TAMA', theme: '#7a1fa2', parts: { jobs: false } });

  // What they typed is kept on this device: after a reload, the form is as they left it.
  await page.reload();
  await expect(page.locator('#wb-restored')).toBeVisible();
  await expect(step(page, GET)).toBeVisible();
  await page.locator('[data-goto="1"]').click();
  await expect(page.locator('#wb-svc-4-title')).toHaveValue('Get a market stall');

  // The settings file fills the form on another device.
  await page.getByRole('button', { name: 'Start again with an empty form' }).click();
  await expect(page.locator('#wb-name')).toHaveValue('');
  await page.locator('#wb-settings').setInputFiles({ name: 'ggds-site.json', mimeType: 'application/json', buffer: Buffer.from(text('ggds-site.json')) });
  await expect(page.locator('#wb-name')).toHaveValue('Tamale Metropolitan Assembly');
  await expect(page.locator('#wb-theme')).toHaveValue('custom');
  await expect(page.getByLabel('District assembly')).toBeChecked();
  await page.locator('[data-goto="1"]').click();
  await expect(page.locator('#wb-svc-4-title')).toHaveValue('Get a market stall');
  expect(csp).toEqual([]);
});

test('changing the kind of institution changes the example words, but never words someone has written', async ({ page }) => {
  await page.goto('/builder.html');
  await page.getByLabel('Hospital or health service').check();
  await page.locator('[data-goto="1"]').click();
  await expect(page.locator('#wb-svc-0-title')).toHaveValue('Book an appointment');
  await page.locator('#wb-question').fill('Our own question');
  await page.locator('[data-goto="0"]').click();
  await page.getByLabel('School, college or university').check();
  await page.locator('[data-goto="1"]').click();
  await expect(page.locator('#wb-svc-0-title')).toHaveValue('Apply for admission');
  await expect(page.locator('#wb-question')).toHaveValue('Our own question');
});

test('on WordPress: the pages, news and menus as a WordPress import', async ({ page }) => {
  await page.goto('/builder.html');
  await who(page);
  await page.locator('[data-goto="3"]').click();
  await page.locator('#wb-phone').fill('0372 022 000');
  await page.locator('#wb-email').fill('info@tama.gov.gh');
  await page.locator(`[data-goto="${GET}"]`).click();
  await page.getByLabel('On WordPress').check();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my website' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('tama-wordpress.zip');
  await expect(page.locator('#wb-next')).toContainText('Tools > Import > WordPress');
  const zip = readZip(new Uint8Array(readFileSync(await file.path())));
  const wxr = new TextDecoder().decode(zip['tama-wordpress/wordpress-import.xml']);
  expect(wxr).toContain('<wp:term_name><![CDATA[Main sections]]></wp:term_name>');
  expect(wxr).toContain('<title>Apply for a building permit</title>');
  expect(zip['tama-wordpress/README.md']).toBeTruthy();
  expect(zip['tama-wordpress/index.html']).toBeUndefined();
});

test('the preview at full screen: over the whole page, nothing behind it can be reached, and Escape closes it', async ({ page }) => {
  // Measured without the short scale-in, which would make the box smaller for a moment.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/builder.html');
  await openPreview(page);
  const full = page.getByRole('button', { name: 'Full screen' });
  await full.click();
  const aside = page.locator('.docs-wb__aside');
  await expect(page.getByRole('button', { name: 'Exit full screen' })).toHaveAttribute('aria-pressed', 'true');
  const box = await aside.boundingBox();
  const view = page.viewportSize()!;
  expect(box!.width).toBeGreaterThanOrEqual(view.width - 1);
  expect(box!.height).toBeGreaterThanOrEqual(view.height - 1);
  expect(await page.locator('#wb-form').evaluate((el) => el.closest('[inert]') !== null)).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
  // Phone size still works inside it.
  await page.getByRole('button', { name: 'Phone size' }).click();
  await expect(page.locator('#wb-preview')).toHaveClass(/docs-wb__preview--phone/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Full screen' })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Full screen' })).toHaveAttribute('aria-pressed', 'false');
  expect(await page.locator('#wb-form').evaluate((el) => el.closest('[inert]') !== null)).toBe(false);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
});

test('a colour too light to read: the website uses the nearest darker shade, and says so', async ({ page }) => {
  await page.goto('/builder.html');
  await page.locator('[data-goto="3"]').click();
  await page.locator('#wb-theme').selectOption('custom');
  await page.locator('#wb-colour').fill('#ffcc00');
  await expect(page.locator('#wb-colour-status')).toContainText('too light to read on white');
  expect(await page.locator('#wb-preview').evaluate((el) => el.style.getPropertyValue('--ggds-color-institution'))).not.toBe('#ffcc00');
});

test('the homepage leads to the builder, and the builder to GGDS Switch for WordPress websites', async ({ page }) => {
  // The homepage's four routes lead to Make a website, whose first button is the builder.
  await page.goto('/index.html');
  await page.locator('.docs-routes').getByRole('link', { name: 'Make a website' }).click();
  await expect(page).toHaveURL(/make-a-website\.html$/);
  await page.getByRole('main').getByRole('link', { name: 'Make your website' }).first().click();
  await expect(page).toHaveURL(/builder\.html$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Make your website');
  await page.getByRole('link', { name: 'GGDS Switch' }).click();
  await expect(page).toHaveURL(/wordpress\.html$/);
});

test('check your answers: every answer by step, and each Change link goes to its field and comes back', async ({ page }) => {
  const csp = watchCsp(page);
  await page.goto('/builder.html');
  await who(page);
  await page.locator(`[data-goto="3"]`).click();
  await page.locator('#wb-phone').fill('0372 022 000');
  await page.locator('#wb-email').fill('info@tama.gov.gh');
  await page.locator('#wb-office1-lines').fill('Assembly Hall\nTamale');
  await page.locator(`[data-goto="${CHECK}"]`).click();
  const check = page.locator('#wb-check');
  await expect(page.getByRole('heading', { name: 'Step 5 of 6: Check your answers' })).toBeFocused();
  // Grouped under each of the first four steps' names, as GGDS summary lists.
  await expect(check.locator('h3')).toHaveText(['Who you are', 'What people come to do', 'Your other pages', 'Contact details and look']);
  const row = (key: string) => check.locator('.ggds-summary-list__row').filter({ has: page.locator('dt', { hasText: key }) }).first();
  await expect(row('Full name').locator('dd').first()).toHaveText('Tamale Metropolitan Assembly');
  await expect(row('What kind of institution are you?').locator('dd').first()).toHaveText('District assembly');
  await expect(row('Main office address').locator('dd').first()).toHaveText('Assembly HallTamale');
  // Each link names its answer for screen readers.
  await expect(row('Full name').getByRole('link')).toHaveAccessibleName('Change full name');

  // Change: back to the step, focus on that exact field; Continue comes back here.
  await row('Main office address').getByRole('link').click();
  await expect(page.locator('#wb-office1-lines')).toBeFocused();
  await expect(step(page, 3)).toBeVisible();
  await page.locator('#wb-office1-lines').fill('Assembly Hall\nTamale\nNT-000-0001');
  await next(page, 3);
  await expect(step(page, CHECK)).toBeVisible();
  await expect(row('Main office address').locator('dd').first()).toContainText('NT-000-0001');

  // A field two disclosures deep (Leadership and structure, then the organisational chart, folded on phones).
  const part = check.locator('.ggds-summary-list__row').filter({ has: page.locator('dt', { hasText: 'Leadership and structure: Part 1: Part of the institution' }) });
  await part.getByRole('link').click();
  await expect(page.locator('#wb-org-0-name')).toBeFocused();
  await expect(page.locator('#wb-org-0-name')).toBeInViewport();
  await next(page, 2);
  await expect(step(page, CHECK)).toBeVisible();

  // Continue on Check your answers checks every step, not just one.
  await page.locator('[data-goto="0"]').click();
  await page.locator('#wb-host').fill('');
  await page.locator(`[data-goto="${CHECK}"]`).click();
  await expect(row('Your website\'s address').locator('dd').first()).toHaveText('Not given yet');
  await next(page, CHECK);
  await expect(page.locator('#wb-errors')).toBeFocused();
  await expect(page.locator('#wb-errors').getByRole('link')).toHaveText(["Enter your website's address"]);
  await page.locator('#wb-errors').getByRole('link').click();
  await expect(page.locator('#wb-host')).toBeFocused();
  expect(csp).toEqual([]);
});

test('after a download, the answers can be removed from this device', async ({ page }) => {
  await page.goto('/builder.html');
  await who(page);
  await page.locator('[data-goto="3"]').click();
  await page.locator('#wb-phone').fill('0372 022 000');
  await page.locator('#wb-email').fill('info@tama.gov.gh');
  await page.locator(`[data-goto="${GET}"]`).click();
  await expect(page.locator('#wb-forget')).toBeHidden();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my website' }).click();
  await download;
  await expect(page.locator('#wb-forget')).toBeVisible();
  await expect(page.locator('#wb-forget')).toContainText('On a shared or public computer');
  expect(await page.evaluate(() => localStorage.getItem('ggds-website-builder'))).not.toBeNull();
  await page.getByRole('button', { name: 'Remove my answers from this device' }).click();
  await expect(page.locator('#wb-forgotten')).toBeFocused();
  await expect(page.locator('#wb-forgotten')).toContainText('Your answers have been removed from this device');
  await expect(page.locator('#wb-done')).toBeHidden();
  await expect(page.locator('#wb-forget')).toBeHidden();
  await expect(step(page, 0)).toBeVisible();
  await expect(page.locator('#wb-name')).toHaveValue('');
  expect(await page.evaluate(() => localStorage.getItem('ggds-website-builder'))).toBeNull();
  // Nothing is kept again until they type; after a reload, nothing was kept.
  await page.reload();
  await expect(page.locator('#wb-restored')).toBeHidden();
  await expect(page.locator('#wb-name')).toHaveValue('');
  expect(await page.evaluate(() => localStorage.getItem('ggds-website-builder'))).toBeNull();
});

test('on a phone the preview and a step\'s optional parts are folded; on a wide screen they are open', async ({ page }) => {
  const folds = () => page.locator('[data-wb-fold]').evaluateAll((ds) => ds.map((d) => (d as HTMLDetailsElement).open));
  for (const [width, open] of [[390, false], [1440, true]] as const) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/builder.html');
    expect(await page.locator('#wb-pv').evaluate((d: HTMLDetailsElement) => d.open)).toBe(open);
    expect(await folds()).toEqual(Array(5).fill(open));
    await expect(page.locator('#wb-pv > summary')).toBeVisible({ visible: !open });
    // Wide: the preview sits beside the form and stays in view as the page scrolls.
    if (open) expect(await page.locator('.docs-wb__aside').evaluate((el) => getComputedStyle(el).position)).toBe('sticky');
  }
  // On a phone, "Preview your website" opens it below the form, and the steps show numbers only, named for screen
  // readers.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/builder.html');
  await page.locator('#wb-pv > summary').click();
  await expect(page.locator('#wb-preview')).toBeVisible();
  // Label in name (2.5.3): each step's name starts with the number people see.
  await expect(page.locator('[data-goto="1"]')).toHaveAccessibleName('2 What people come to do');
  const links = page.locator('.docs-wb__steplink');
  for (let i = 0; i < 6; i++) await expect(links.nth(i)).toHaveAccessibleName(new RegExp(`^${i + 1} \\S`));
  await expect(page.locator('[data-goto="1"] .docs-wb__name')).toHaveCSS('position', 'absolute');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('builder.html#carry-on opens "Made a website here before?" with focus on the file field', async ({ page }) => {
  await page.goto('/builder.html#carry-on');
  await expect(page.locator('#carry-on')).toHaveAttribute('open', '');
  await expect(page.locator('#wb-settings')).toBeFocused();
});

test('axe finds nothing on any step, with errors, on Check your answers, or after a download, at 1440 and 390', async ({ page, browserName }, info) => {
  test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'axe in Chromium, at both widths, once');
  test.setTimeout(120_000);
  const found: string[] = [];
  const axe = async (state: string) => {
    // Every disclosure open, so what they hold is checked too.
    await page.evaluate(() => { for (const d of document.querySelectorAll('[data-step]:not([hidden]) details, #wb-pv')) (d as HTMLDetailsElement).open = true; });
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    found.push(...violations.map((v) => `${state}: ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${state}: no sideways scroll`).toBe(true);
  };
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/builder.html');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await axe(`${width} step 1`);
    await next(page, 0);
    await axe(`${width} step 1 with errors`);
    await who(page);
    for (const n of [1, 2, 3]) { await next(page, n - 1); await axe(`${width} step ${n + 1}`); }
    await page.locator('#wb-phone').fill('0372 022 000');
    await page.locator('#wb-email').fill('info@tama.gov.gh');
    await page.locator('#wb-theme').selectOption('custom');
    await next(page, 3);
    await axe(`${width} check your answers`);
    await next(page, CHECK);
    await page.getByLabel('Our developer builds it with a framework').check();
    await axe(`${width} step 6`);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download my website' }).click();
    await download;
    await axe(`${width} after the download`);
    await page.getByRole('button', { name: 'Remove my answers from this device' }).click();
    await axe(`${width} answers removed`);
  }
  expect(found).toEqual([]);
});

test('the builder does not move as its scripts arrive late (CLS 0), at 390 and 1440', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'layout shifts are measured in Chromium only');
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 844 } });
    const page = await context.newPage();
    await page.route(/\.(js|json)$/, async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
    await page.addInitScript(() => {
      (window as unknown as { cls: number }).cls = 0;
      new PerformanceObserver((list) => { for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/builder.html');
    await page.waitForTimeout(4000);
    expect(await page.evaluate(() => (window as unknown as { cls: number }).cls), `CLS at ${width}`).toBe(0);
    await context.close();
  }
});

test('with a keyboard alone: Continue, the error summary, a step in the progress list and a Change link', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit, like Safari by default, does not stop on links with Tab');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/builder.html');
  const continueButton = step(page, 0).getByRole('button', { name: 'Continue' });
  await continueButton.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#wb-errors')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#wb-errors a').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#wb-name')).toBeFocused();
  await page.keyboard.type('Tamale Metropolitan Assembly');
  // The progress list's links are reached with Tab, and show where focus is.
  const link = page.locator('[data-goto="3"]');
  await link.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Step 4 of 6: Contact details and look' })).toBeFocused();
  await page.locator('[data-goto="4"]').focus();
  await page.keyboard.press('Enter');
  const change = page.locator('#wb-check a[data-change="wb-name"]');
  await change.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#wb-name')).toBeFocused();
});
