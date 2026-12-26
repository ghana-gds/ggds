// The navy footer, and the real coat of arms in it and in the banner.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const REAL_ARMS = readFileSync(new URL('../../packages/icons/marks/ghana-arms.svg', import.meta.url), 'utf8');

const DESKTOP = { width: 1280, height: 900 };
const PAGE = '/examples/page/1-default.html';

test('the footer bar starts where the footer columns start', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto(PAGE);
  const contentLeft = (selector: string) => page.locator(selector).first()
    .evaluate((el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingInlineStart));
  expect(Math.abs(await contentLeft('.ggds-footer__bar') - await contentLeft('.ggds-footer__main'))).toBeLessThanOrEqual(1);
});

test('the real coat of arms loads for the banner and the footer', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto(PAGE);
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

test('the footer is the navy footer, with the coat of arms behind it', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto(PAGE);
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
  // The same navy in the dark scheme.
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(footer).toHaveCSS('background-color', 'rgb(0, 51, 77)');
});

test.describe('on phones and touch screens', () => {
  /** Every link in the footer that is under 44px tall, as "words: height", and how many links there are. */
  const short = (page: Page) => page.locator('.ggds-footer a').evaluateAll((links) => {
    const low = links.map((a) => [a.textContent!.trim(), a.getBoundingClientRect().height] as const).filter(([, height]) => height < 44);
    return { links: links.length, low: low.map(([words, height]) => `${words}: ${Math.round(height)}px`) };
  });

  for (const example of ['footer/1-default', 'footer/2-service', 'page/1-default']) {
    test(`every link is at least 44px tall: ${example}`, async ({ page, browser }) => {
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(`/examples/${example}.html`);
        const found = await short(page);
        expect(found.links).toBeGreaterThan(4);
        expect(found.low, `at ${width}px`).toEqual([]);
      }
      // A tablet is as wide as a computer: only its touch screen tells them apart.
      const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
      const tablet = await context.newPage();
      await tablet.goto(`/examples/${example}.html`);
      if (await tablet.evaluate(() => matchMedia('(hover: none)').matches)) expect((await short(tablet)).low, 'on a tablet').toEqual([]);
      await context.close();
    });
  }

  test('sections sit two by two, headings level with each other, and a link of two lines stands clear of the next', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/examples/footer/1-default.html');
    const at = await page.locator('.ggds-footer__sections').evaluate((sections) => {
      const words = (e: Element) => { const range = document.createRange(); range.selectNodeContents(e); return range.getBoundingClientRect(); };
      const [first, second] = [...sections.children];
      second!.querySelector('.ggds-footer__heading')!.textContent = 'Follow us'; // the one heading that is not a link
      const links = [...second!.querySelectorAll('.ggds-footer__list a')];
      links[0]!.textContent = 'Publications, reports and organisational structure';
      const [long, next] = links.map(words);
      return {
        offTop: Math.abs(words(first!.querySelector('.ggds-footer__heading a')!).top - words(second!.querySelector('.ggds-footer__heading')!).top),
        beside: second!.getBoundingClientRect().left > first!.getBoundingClientRect().right,
        lines: Math.round(long!.height / parseFloat(getComputedStyle(links[0]!).lineHeight)),
        clear: next!.top - long!.bottom,
      };
    });
    expect(at.beside).toBe(true);
    expect(at.offTop).toBeLessThanOrEqual(1);
    expect(at.lines).toBeGreaterThan(1);
    expect(at.clear).toBeGreaterThanOrEqual(12);
  });

  test('every line of the bottom row starts at the same edge, and no link stands apart from the rest', async ({ page }) => {
    await page.goto('/examples/footer/1-default.html');
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 844 });
      const lines = await page.locator('.ggds-footer__bar').evaluate((bar) => {
        const edge = bar.getBoundingClientRect().left + parseFloat(getComputedStyle(bar).paddingLeft);
        const found = new Map<number, DOMRect[]>();
        for (const item of bar.children) {
          const box = item.getBoundingClientRect();
          found.set(Math.round(box.top), [...(found.get(Math.round(box.top)) ?? []), box]);
        }
        // The arms open the first line, so only the lines after it start with an item.
        return [...found.values()].map((line, i) => ({ start: i ? line[0]!.left - edge : 0, gaps: line.slice(1).map((box, j) => box.left - line[j]!.right) }));
      });
      expect(lines.length, `lines at ${width}px`).toBeGreaterThan(1);
      for (const { start, gaps } of lines) {
        expect(Math.abs(start), `start of a line at ${width}px`).toBeLessThanOrEqual(1);
        for (const gap of gaps) expect(gap, `gap at ${width}px`).toBeLessThanOrEqual(24.5);
      }
    }
  });
});
