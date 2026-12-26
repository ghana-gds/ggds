// The forms in the patterns are copied into real services, so each one has to work as it stands: every answer is sent,
// files too, and nothing on the page waits for a script that is not there.
import { expect, test } from '@playwright/test';
import { EXAMPLES } from './pages.ts';

const PATTERNS = EXAMPLES.filter((path) => path.startsWith('/examples/patterns/'));

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every field in a pattern is in a form people can send, and no button does nothing', async ({ page }) => {
    const faults: string[] = [];
    let fields = 0;
    for (const path of PATTERNS) {
      await page.goto(path);
      const found = await page.evaluate(() => {
        const list: string[] = [];
        const all = [...document.querySelectorAll<HTMLInputElement>('input:not([type="hidden"]), select, textarea')];
        for (const field of all) if (!field.form) list.push(`#${field.id} is in no form`);
        for (const form of document.forms) {
          const to = `the form to ${form.getAttribute('action')}`;
          const send = [...form.elements].filter((e) => e.matches('button:not([type]), [type="submit"]'));
          if (!send.some((button) => !button.matches(':disabled, [aria-disabled="true"]'))) list.push(`${to} has no button that sends it`);
          if (form.querySelector('[type="file"]') && form.enctype !== 'multipart/form-data') list.push(`${to} sends the name of the file, not the file`);
        }
        for (const button of document.querySelectorAll('button[type="button"]')) {
          if (button.checkVisibility({ visibilityProperty: true })) list.push(`"${button.textContent!.trim()}" shows, and does nothing`);
        }
        return { list, fields: all.length };
      });
      fields += found.fields;
      faults.push(...found.list.map((fault) => `${path}: ${fault}`));
    }
    expect(fields, 'fields checked').toBeGreaterThan(40);
    expect(faults).toEqual([]);
  });

  test('the filters on a results page send the search with them, and the count comes straight after the search box', async ({ page }) => {
    await page.goto('/examples/patterns/search-results/1-results.html');
    for (const width of [390, 1200]) {
      await page.setViewportSize({ width, height: 900 });
      const summary = page.locator('summary', { hasText: 'Filter results' });
      if (width < 1024) await summary.click();
      else await expect(summary).toBeHidden();
      const type = page.getByRole('group', { name: 'Type' });
      await expect(type).toHaveCount(1); // the other copy of the filters is not there for anyone
      await type.getByLabel('Lists').check();
      const sent = await type.evaluate((group: HTMLFieldSetElement) => new URLSearchParams([...new FormData(group.form!)] as [string, string][]).toString());
      expect(sent, `at ${width}px`).toBe('q=courier+licence&type=lists');
      await expect(page.getByRole('button', { name: 'Apply filters' })).toHaveCount(1);
    }
    expect(await page.locator('form[role="search"] + *').textContent()).toBe('24 results for ‘courier licence’');
  });
});

test('an upload refuses a file over the size its hint gives, in the same words', async ({ page }) => {
  let uploads = 0;
  for (const path of EXAMPLES) {
    await page.goto(path);
    const upload = page.locator('[data-ggds-module="file-upload"]');
    if (!(await upload.count())) continue;
    uploads++;
    const size = (await upload.locator('.ggds-hint').innerText()).match(/up to ((\d+) MB)/)!;
    await expect(upload, path).toHaveClass(/ggds-file-upload--enhanced/);
    const files = [0, 1].map((over) => ({ name: `photo-${over}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.alloc(Number(size[2]) * 1e6 + over) }));
    for (const file of files) await upload.locator('input[type="file"]').setInputFiles(file).then(() => expect(upload.locator('.ggds-file-upload__row'), path).toContainText(file.name));
    await expect(upload.locator('.ggds-file-upload__error'), path).toHaveText(`photo-1.jpg is too large. The largest is ${size[1]}.`);
  }
  expect(uploads).toBe(3);
});

test('on the approve page people can ask for a check at any time, and the button says when it is checking', async ({ page }) => {
  await page.goto('/examples/patterns/take-a-payment/3-approve.html');
  const button = page.locator('button[type="submit"]');
  await expect(button).toHaveAccessibleName('I have approved it');
  await expect(button).toBeEnabled();
  const width = (await button.boundingBox())!.width;
  // What a site does while it asks its payment provider.
  await button.evaluate((b) => { b.dataset['state'] = 'busy'; b.setAttribute('aria-disabled', 'true'); });
  await expect(button).toHaveAccessibleName('Checking your payment');
  expect((await button.boundingBox())!.width).toBe(width);
});
