import { readFileSync } from 'node:fs';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
// @ts-expect-error a plain module, without types
import { QUESTIONS } from '../../docs/first-return/questions.mjs';

// "Prepare your first return" (docs/first-return/): from the start to the files, as a person would go through it.
// Every answer not listed is Yes, and social media does not apply. The example report answers five.
const ANSWERS: Record<string, string> = { owners: 'no', backup: 'no', people: 'no', twostep: 'no', pentest: 'unsure', risks: 'partly', accounts: 'na', email: 'na', admins: 'na', socialmfa: 'na', archive: 'na' };

test('from the first question to the Word, Excel and saved files, and back again', async ({ page }, info) => {
  test.slow();
  page.on('dialog', (d) => d.accept());
  const look = async (name: string) => {
    if (info.project.name === 'desktop' || info.project.name === 'phone') expect((await new AxeBuilder({ page }).analyze()).violations, name).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name}: sideways scroll`).toBeLessThanOrEqual(0);
    if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/${info.project.name}-${name}.png`, fullPage: true });
  };
  const next = () => page.locator('#app form button[type="submit"]').click();
  await page.goto('/first-return.html', { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Start now' }).click();
  await next();
  await expect(page.getByRole('alert')).toContainText('Enter the name of your institution');
  await look('1-about-errors');
  await page.getByLabel('Name of your institution').fill('Example Agency');
  await page.getByLabel('Website address').fill('www.example.gov.gh');
  await page.getByLabel('Who is preparing this return?').fill('Ama Owusu, Communications Officer');
  await next();
  await page.getByRole('button', { name: 'Try it with an example report' }).click();
  await expect(page.locator('#app')).toContainText('It answered 5 questions.');
  await look('2-check');
  await page.getByRole('button', { name: 'Continue' }).click();
  await next();
  await expect(page.getByRole('alert')).toContainText('Choose an answer');
  const checked = ['domain', 'https', 'pages', 'rti', 'links'];
  for (const q of QUESTIONS) {
    await expect(page.locator('h1')).toHaveText(q.q);
    if (!checked.includes(q.id)) await page.locator(`#a-${ANSWERS[q.id] ?? 'yes'}`).check();
    else await expect(page.locator('#app')).toContainText('Answered by your website check');
    if (q.id === 'rti') await look('3-question');
    await next();
  }
  await expect(page.locator('.fr-totals')).toHaveText('In place21To fix8To find out1');
  await look('4-results');
  await page.getByRole('link', { name: /Change.*Does every main part/ }).click();
  await page.locator('#a-partly').check();
  await next();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.locator('#ev-coordinator').fill('Memo of 5 January 2027, HR file');
  await look('5-evidence');
  await next();
  await expect(page.locator('.fr-plan h2').first()).toContainText('Turn on two-step verification');
  await page.locator('#who-twostep').fill('Kofi Mensah, IT');
  await page.locator('#by-twostep').fill('2027-01-22');
  await page.locator('#go-twostep').check();
  await look('6-plan');
  await next();
  await page.locator('#m-risks').fill('One person holds every password');
  await look('7-more');
  await next();
  await look('8-done');
  await expect(page.locator('.ggds-notice--warning')).toContainText('No coordinator is named');
  const files: string[] = [];
  for (const b of ['Download the return', 'Download the plan', 'Download the registers', 'Save my answers']) {
    const [d] = await Promise.all([page.waitForEvent('download'), page.locator('#app').getByRole('button', { name: b }).click()]);
    const to = info.outputPath(d.suggestedFilename());
    await d.saveAs(to);
    if (process.env['SHOTS']) await d.saveAs(`${process.env['SHOTS']}/${d.suggestedFilename()}`);
    files.push(to);
  }
  expect(readFileSync(files[0]!).subarray(0, 2).toString()).toBe('PK');
  expect(readFileSync(files[1]!).subarray(0, 2).toString()).toBe('PK');
  expect(readFileSync(files[0]!).toString('utf8')).toContain('Kofi Mensah, IT');
  expect(readFileSync(files[0]!).toString('utf8')).toContain('One person holds every password');
  await page.getByRole('button', { name: 'Start again' }).click();
  await page.locator('[data-load]').setInputFiles(files[3]!);
  await expect(page.locator('h1')).toHaveText('Where Example Agency stands');
});

test('the browser’s Back button and a refresh keep the answers, and a later screen cannot be opened early', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/first-return.html#done', { waitUntil: 'load' });
  await expect(page.locator('h1')).toHaveText('Prepare your first return');
  await page.getByRole('button', { name: 'Start now' }).click();
  await page.getByLabel('Name of your institution').fill('Example Agency');
  await page.getByLabel('Website address').fill('www.example.gov.gh');
  await page.locator('#app form button[type="submit"]').click();
  await page.getByRole('button', { name: 'Continue without a report' }).click();
  await page.locator('#a-partly').check();
  await page.locator('#app form button[type="submit"]').click();
  await expect(page.locator('h1')).toHaveText(QUESTIONS[1].q);
  await page.goBack();
  await expect(page.locator('h1')).toHaveText(QUESTIONS[0].q);
  await expect(page.locator('#a-partly')).toBeChecked();
  await page.goForward();
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('h1')).toHaveText(QUESTIONS[1].q);
  await page.goto('/first-return.html', { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(page.locator('h1')).toHaveText(QUESTIONS[1].q);
});

test('a file that is not a check report is refused, in words', async ({ page }) => {
  await page.goto('/first-return.html', { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Start now' }).click();
  await page.getByLabel('Name of your institution').fill('A & <b>B</b>');
  await page.getByLabel('Website address').fill('b.gov.gh');
  await page.locator('#app form button[type="submit"]').click();
  await page.locator('[data-report]').setInputFiles({ name: 'x.md', mimeType: 'text/markdown', buffer: Buffer.from('hello') });
  await expect(page.locator('.fr-msg')).toContainText('not a GGDS check report');
  // The same report as Windows PowerShell saves it: UTF-16, with Windows line endings.
  const report = (await (await page.request.get('/assets/first-return/example-report.md')).text()).replace(/\n/g, '\r\n');
  await page.locator('[data-report]').setInputFiles({ name: 'report.md', mimeType: 'text/markdown', buffer: Buffer.from(`\uFEFF${report}`, 'utf16le') });
  await expect(page.locator('#app')).toContainText('It answered 5 questions.');
});
