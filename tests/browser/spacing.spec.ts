// Space between things, measured as people see it: from the line, box, picture or words above, not from the element's edge.
import { expect, test } from '@playwright/test';
import { EXAMPLES } from './pages.ts';

test('in every example, headings stand clear of what is above them and no words touch the edge of the screen', async ({ page }) => {
  test.slow();
  const close: string[] = [];
  let headings = 0;
  for (const example of EXAMPLES) {
    await page.goto(example);
    const found = await page.evaluate(() => {
      const shown = (e: Element) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('.ggds-visually-hidden, .ggds-skip-link');
      const all = [...document.body.querySelectorAll('*')].filter(shown);
      const ground = getComputedStyle(document.body).backgroundColor;
      const clear = 'rgba(0, 0, 0, 0)';
      const label = (e: Element) => e.textContent!.trim().replace(/\s+/g, ' ').slice(0, 40);
      /** The box around an element's own words, if it has any. */
      const words = (e: Element) => {
        const text = [...e.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
        if (!text.length) return null;
        const range = document.createRange();
        range.setStart(text[0], 0);
        range.setEnd(text.at(-1)!, text.at(-1)!.textContent!.length);
        return range.getBoundingClientRect();
      };
      const drawn = (e: Element) => /^(img|svg|video|input|select|textarea|button)$/i.test(e.tagName);
      /** Where an element ends for the eye: its line, fill or picture, or else its last line of words. */
      const seen = (e: Element) => {
        const style = getComputedStyle(e);
        const line = parseFloat(style.borderBottomWidth) > 0 && style.borderBottomColor !== clear;
        const fill = style.backgroundColor !== clear && style.backgroundColor !== ground;
        return line || fill || drawn(e) ? e.getBoundingClientRect() : words(e);
      };
      const list: string[] = [];
      let headings = 0;
      for (const h of all.filter((e) => /^H[1-6]$/.test(e.tagName))) {
        const range = document.createRange();
        range.selectNodeContents(h);
        const top = range.getBoundingClientRect();
        if (!top.width) continue;
        headings++;
        for (const e of all) {
          if (e.contains(h) || h.contains(e) || !(e.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
          const above = seen(e);
          if (!above?.width || !above.height || above.right <= top.left || above.left >= top.right || above.bottom > top.top + 4) continue;
          if (top.top - above.bottom < 8) { list.push(`"${label(h)}" is ${Math.round(top.top - above.bottom)}px under ${e.tagName.toLowerCase()}.${e.classList[0] ?? ''}`); break; }
        }
      }
      const width = document.documentElement.clientWidth;
      for (const e of all) {
        const box = words(e) ?? (drawn(e) && !/^(img|video)$/i.test(e.tagName) ? e.getBoundingClientRect() : null); // a photo may fill the screen
        if (!box?.width) continue;
        // The part that shows: icon buttons clip their words. A row that scrolls sideways may run past the edge.
        let { left, right } = box;
        let scrolls = false;
        for (let p: Element | null = e; p && p !== document.body; p = p.parentElement) {
          const overflow = getComputedStyle(p).overflowX;
          if (/auto|scroll/.test(overflow)) scrolls = true;
          if (/hidden|clip/.test(overflow)) { const clip = p.getBoundingClientRect(); left = Math.max(left, clip.left); right = Math.min(right, clip.right); }
        }
        if (scrolls || right - left < 1) continue;
        if (left < 10 || right > width - 10) list.push(`"${label(e) || e.tagName}" is ${Math.round(Math.min(left, width - right))}px from the edge of the screen`);
      }
      return { list, headings };
    });
    headings += found.headings;
    close.push(...found.list.map((x) => `${example}: ${x}`));
  }
  expect(headings, 'headings measured').toBeGreaterThan(100);
  expect(close).toEqual([]);
});

test('in every example, words under a button or a box stand clear of it', async ({ page }) => {
  test.slow();
  const close: string[] = [];
  let controls = 0;
  for (const example of EXAMPLES) {
    await page.goto(example);
    const found = await page.evaluate(() => {
      const all = [...document.body.querySelectorAll('*')].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('.ggds-visually-hidden, .ggds-skip-link'));
      const clear = 'rgba(0, 0, 0, 0)';
      const label = (e: Element) => (e.textContent!.trim() || e.id).replace(/\s+/g, ' ').slice(0, 40);
      const list: string[] = [];
      let controls = 0;
      for (const control of all.filter((e) => e.matches('button, .ggds-button, select, textarea, input:not([type="radio"], [type="checkbox"])'))) {
        const style = getComputedStyle(control);
        if (style.backgroundColor === clear && (style.borderBottomColor === clear || !parseFloat(style.borderBottomWidth))) continue; // nothing drawn to touch
        const box = control.getBoundingClientRect();
        controls++;
        for (const e of all) {
          // A hint belongs to its box, so it sits close under it.
          if (control.contains(e) || e.contains(control) || e.closest('.ggds-hint') || !(control.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
          const text = [...e.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
          if (!text.length) continue;
          const range = document.createRange();
          range.setStart(text[0], 0);
          range.setEnd(text.at(-1)!, text.at(-1)!.textContent!.length);
          const words = range.getBoundingClientRect();
          if (!words.width || words.right <= box.left || words.left >= box.right || words.top < box.bottom - 4 || words.top - box.bottom >= 8) continue;
          list.push(`"${label(e)}" is ${Math.round(words.top - box.bottom)}px under "${label(control)}"`);
          break;
        }
      }
      return { list, controls };
    });
    controls += found.controls;
    close.push(...found.list.map((x) => `${example}: ${x}`));
  }
  expect(controls, 'controls measured').toBeGreaterThan(100);
  expect(close).toEqual([]);
});

test('the step numbers line up with each other and with their icons', async ({ page }) => {
  for (const example of ['1-urgent', '2-how-it-works']) {
    await page.goto(`/examples/steps/${example}.html`);
    const numbers = await page.locator('.ggds-steps__item').evaluateAll((items) => items.map((item) => {
      const box = item.getBoundingClientRect();
      const style = getComputedStyle(item);
      const number = getComputedStyle(item, '::after');
      const icon = item.querySelector('.ggds-steps__icon')!.getBoundingClientRect();
      const top = box.top + parseFloat(style.borderTopWidth) + parseFloat(number.top);
      return { fromEnd: Math.round(parseFloat(number.right)), offIcon: Math.abs(top + parseFloat(number.height) / 2 - (icon.top + icon.height / 2)) };
    }));
    expect(numbers.length, example).toBeGreaterThan(2);
    expect(new Set(numbers.map((n) => n.fromEnd)).size, `${example}: ${JSON.stringify(numbers)}`).toBe(1);
    for (const n of numbers) expect(n.offIcon, `${example}: ${JSON.stringify(numbers)}`).toBeLessThanOrEqual(1);
  }
});

test('Show all steps lines up with the steps’ titles, and stays closer to them than to what follows', async ({ page }) => {
  await page.goto('/examples/steps/3-guide.html');
  await page.locator('[data-ggds-steps]').evaluate((guide) => guide.insertAdjacentHTML('afterend', '<div class="ggds-notice"><p>After the guide</p></div>'));
  const at = await page.locator('.ggds-steps__all').evaluate((button) => {
    const words = (node: Node) => { const range = document.createRange(); range.selectNodeContents(node); return range.getBoundingClientRect(); };
    const title = [...document.querySelectorAll('.ggds-steps__summary')].at(-1)!;
    const box = button.getBoundingClientRect();
    return { offTitle: Math.abs(words(button).left - words(title.lastChild!).left), above: box.top - title.getBoundingClientRect().bottom, below: document.querySelector('.ggds-notice')!.getBoundingClientRect().top - box.bottom };
  });
  expect(at.offTitle).toBeLessThanOrEqual(1);
  expect(at.below).toBeGreaterThanOrEqual(16);
  expect(at.above).toBeLessThan(at.below);
});

test('the service footer has the page’s side margins, and the same space above and below its row', async ({ page }) => {
  await page.goto('/examples/footer/2-service.html');
  const row = await page.locator('.ggds-footer--service').evaluate((footer) => {
    const box = footer.getBoundingClientRect();
    const text = (e: Element) => { const range = document.createRange(); range.selectNodeContents(e); return range.getBoundingClientRect(); };
    const links = [...footer.querySelectorAll('a')].map(text);
    const name = text(footer.querySelector('.ggds-footer__service-name')!);
    const container = getComputedStyle(footer.querySelector('.ggds-container')!);
    return { start: links[0].left, margin: footer.querySelector('.ggds-container')!.getBoundingClientRect().left + parseFloat(container.paddingLeft), gutter: parseFloat(container.paddingLeft), above: links[0].top - box.top, below: box.bottom - Math.max(name.bottom, links.at(-1)!.bottom) };
  });
  expect(row.gutter).toBeGreaterThanOrEqual(16);
  expect(Math.abs(row.start - row.margin)).toBeLessThanOrEqual(1);
  expect(Math.abs(row.above - row.below)).toBeLessThanOrEqual(2);
  expect(row.above).toBeLessThan(32);
});

test('contents links start level with their heading, bars level with the number beside them, and figures stand clear of a name', async ({ page }) => {
  /** The box around an element's words. */
  const words = (element: Element) => { const range = document.createRange(); range.selectNodeContents(element); const { left, top, bottom } = range.getBoundingClientRect(); return { left, top, bottom }; };

  await page.goto('/examples/contents-list/1-default.html');
  const title = await page.locator('.ggds-contents__title').evaluate(words);
  for (const link of await page.locator('.ggds-contents__link').all()) expect(Math.abs((await link.evaluate(words)).left - title.left)).toBeLessThanOrEqual(1);

  await page.goto('/examples/meter/1-in-a-table.html');
  const bars = await page.locator('.ggds-meter').all();
  expect(bars.length).toBe(4);
  for (const bar of bars) {
    const box = (await bar.boundingBox())!;
    const number = await bar.locator('xpath=../preceding-sibling::td[1]').evaluate(words);
    expect(Math.abs(box.y + box.height / 2 - (number.top + number.bottom) / 2)).toBeLessThanOrEqual(1);
  }

  await page.goto('/examples/page-heading/1-account.html');
  const name = await page.locator('.ggds-page-heading__title').evaluate(words);
  expect((await page.locator('.ggds-key-figures').boundingBox())!.y - name.bottom).toBeGreaterThanOrEqual(20);
});

test('when steps or figures wrap, every row starts where the page does, with no line before it', async ({ page }) => {
  for (const [example, list, width] of [['steps/1-urgent', '.ggds-steps', 800], ['key-figures/1-default', '.ggds-key-figures', 800], ['page-heading/1-account', '.ggds-key-figures', 800], ['steps/1-urgent', '.ggds-steps', 390], ['key-figures/1-default', '.ggds-key-figures', 390]] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/examples/${example}.html`);
    const found = await page.locator(list).evaluate((ul) => {
      const items = [...ul.children];
      while (ul.children.length < 7) ul.append(items[ul.children.length % items.length]!.cloneNode(true));
      const parent = ul.parentElement!;
      const start = parent.getBoundingClientRect().left + parseFloat(getComputedStyle(parent).paddingLeft);
      const rows = new Map<number, Element>();
      for (const item of ul.children) { const top = Math.round(item.getBoundingClientRect().top); if (!rows.has(top)) rows.set(top, item); }
      return [...rows.values()].map((first) => {
        const box = first.getBoundingClientRect();
        const line = parseFloat(getComputedStyle(first).borderLeftWidth);
        return { off: Math.round(Math.abs(first.firstElementChild!.getBoundingClientRect().left - start)), line: line > 0 && box.left + line > ul.getBoundingClientRect().left + 0.5 };
      });
    });
    expect(found.length, example).toBeGreaterThan(1);
    for (const row of found) expect(row, `${example} at ${width}px: ${JSON.stringify(found)}`).toEqual({ off: 0, line: false });
  }
});
