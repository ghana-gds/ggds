// Links in running text and in the footer have no underline at rest: their colour and weight tell them apart. Pointing
// at one, or reaching it with the keyboard, underlines it. Where the words around a link are as bold as the link, as in
// an urgent notice, it is underlined at rest too.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { EXAMPLES } from './pages.ts';

const TEXT_PATHS = ['/examples/prose/1-rich-text.html', '/examples/patterns/contact-us/1-contact-page.html', '/starter/apply-for-a-licence.html'];
const PAGE_PATHS = [...TEXT_PATHS, '/examples/page/1-default.html', '/starter/index.html'];

/** The first link in running text: a prose link if the page has one, else the first link in a paragraph. */
const firstProseLink = async (page: Page): Promise<Locator> => {
  const prose = page.locator('main .ggds-prose a').first();
  return (await prose.count()) ? prose : page.locator('main p a:not(.ggds-button)').first();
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

test('a link among other words can be told from them without its colour', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the same rules at every width: measured once');
  test.slow();
  const unclear: string[] = [];
  let links = 0;
  for (const example of EXAMPLES) {
    await page.goto(example);
    const found = await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>('a[href]')]
      .filter((a) => a.checkVisibility() && !a.matches('.ggds-button'))
      .filter((a) => [...a.parentElement!.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && /[\p{L}\p{N}]/u.test(n.data)))
      .map((a) => ({ text: a.textContent!.trim(), clear: getComputedStyle(a).textDecorationLine.includes('underline') || getComputedStyle(a).fontWeight !== getComputedStyle(a.parentElement!).fontWeight })));
    links += found.length;
    unclear.push(...found.filter((l) => !l.clear).map((l) => `${example}: ${l.text}`));
  }
  expect(links).toBeGreaterThan(10);
  expect(unclear).toEqual([]);
});

test('a prose link is underlined on hover', async ({ page }) => {
  for (const path of TEXT_PATHS) {
    await page.goto(path);
    const link = await firstProseLink(page);
    await expect(link, path).toBeVisible();
    await link.hover();
    await expect(link, path).toHaveCSS('text-decoration-line', 'underline');
  }
});

test('a link is underlined on keyboard focus', async ({ page }) => {
  for (const path of TEXT_PATHS) {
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
