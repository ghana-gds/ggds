// The website builder's download is what government websites receive. 0.6.2 changed how builder.html looks and how
// people move through it (six steps, Check your answers, folds on phones), never what is in the zip. For several
// sets of answers, this drives the builder as a person would and checks the zip it downloads, byte for byte:
// - always: against the same website made in Node by @ggds/create's own code (packages/create/lib), from the
//   ggds-site.json inside the zip, with the GGDS files the builder lists (assets/builder/files.json) and the logo;
// - when GGDS_REFERENCE_URL names a served build of an earlier builder (such as 0.6.1's site/, served with its own
//   scripts/serve.mjs), against that builder's zip for the same answers, driven the same way.
// The zip has no timestamps of its own (every entry has the same fixed DOS date); the pages carry the day they were
// made ("reviewed", "checked"), so both builders run on the same day.
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const site = `${root}site/`;
const REFERENCE = process.env['GGDS_REFERENCE_URL'];

// A small square logo, the same bytes for both builders.
const LOGO = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="#7a1fa2"/></svg>');

type Act = ['fill', string, string] | ['check', string] | ['uncheck', string] | ['select', string, string] | ['add', string] | ['logo'];
/** Each set: what a person does, by the fields' ids (the same in every builder since 0.6.0). */
const SETS: Record<string, Act[]> = {
  'Example Agency, as it comes, for an IT team': [
    ['fill', 'wb-name', 'Example Agency'], ['fill', 'wb-short', 'EA'], ['fill', 'wb-purpose', 'We license communications services.'],
    ['fill', 'wb-host', 'www.example.gov.gh'], ['fill', 'wb-phone', '030 000 0000'], ['fill', 'wb-email', 'info@example.gov.gh'],
  ],
  'a district assembly with its own services and pages, put online by themselves': [
    ['check', 'wb-kind-assembly'], ['fill', 'wb-name', 'Tamale Metropolitan Assembly'], ['fill', 'wb-short', 'tama'],
    ['fill', 'wb-purpose', 'We plan, build and look after Tamale.'], ['fill', 'wb-host', 'www.tama.gov.gh'],
    ['fill', 'wb-question', 'What do you need from the assembly today?'],
    ['fill', 'wb-svc-0-title', 'Apply for a building permit now'], ['check', 'wb-svc-0-online'],
    ['add', 'services'], ['fill', 'wb-svc-4-title', 'Get a market stall'], ['fill', 'wb-svc-4-summary', 'In Aboabo and the central market.'],
    ['check', 'wb-svc-4-task'], ['fill', 'wb-svc-4-need', 'your Ghana Card\nyour business name'],
    ['uncheck', 'wb-part-jobs'], ['fill', 'wb-about-who', 'The metropolitan chief executive leads the assembly.'],
    ['fill', 'wb-lead-0-name', 'A. Mahama'], ['fill', 'wb-org-0-name', 'General Assembly'],
    ['fill', 'wb-charter-redress', 'Tell the coordinating director.'], ['fill', 'wb-rti-officer', 'Information officer'],
    ['add', 'rtilog'], ['fill', 'wb-rti-0-period', 'October to December 2026'], ['fill', 'wb-rti-0-received', '4'],
    ['fill', 'wb-procurement-plan', 'Procurement plan 2027'],
    ['fill', 'wb-phone', '0372 022 000'], ['fill', 'wb-hours', 'Monday to Friday, 8am to 5pm'], ['fill', 'wb-email', 'info@tama.gov.gh'],
    ['fill', 'wb-office1-lines', 'Assembly Hall\nTamale\nNT-000-0001'],
    ['fill', 'wb-office2-name', 'Sub-metro office'], ['fill', 'wb-office2-lines', 'Lamashegu\nTamale'],
    ['add', 'social'], ['fill', 'wb-soc-0-url', 'https://www.facebook.com/example'],
    ['add', 'languages'], ['fill', 'wb-lang-0-url', 'https://www.tama.gov.gh/fr/'],
    ['fill', 'wb-privacy-registration', 'PDS-0001'], ['fill', 'wb-emergency-title', 'Floods in Lamashegu'],
    ['check', 'wb-output-self'],
  ],
  'a hospital with its own colour and logo, on WordPress': [
    ['check', 'wb-kind-health'], ['fill', 'wb-name', 'Example Teaching Hospital'], ['fill', 'wb-short', 'ETH'],
    ['fill', 'wb-purpose', 'We care for patients and train doctors.'], ['fill', 'wb-host', 'www.eth.gov.gh'],
    ['fill', 'wb-phone', '030 111 2222'], ['fill', 'wb-email', 'info@eth.gov.gh'],
    ['select', 'wb-theme', 'custom'], ['fill', 'wb-colour', '#7a1fa2'], ['logo'],
    ['check', 'wb-output-wordpress'],
  ],
  'a known institution, too light a colour, for a developer with Astro': [
    ['select', 'wb-known', 'nca'], ['fill', 'wb-purpose', 'We license communications services.'], ['fill', 'wb-host', 'www.nca.gov.gh'],
    ['fill', 'wb-phone', '030 222 3333'], ['fill', 'wb-email', 'info@nca.gov.gh'],
    ['select', 'wb-theme', 'custom'], ['fill', 'wb-colour', '#ffcc00'],
    ['check', 'wb-output-developer'], ['check', 'wb-stack-astro'],
    ['fill', 'wb-forms', 'https://forms.nca.gov.gh/'], ['check', 'wb-live'],
  ],
};

/** What each set must show in its zip, so a set whose answers did not take hold cannot pass by being empty. */
const SEES: Record<string, [string, string | null][]> = {
  'Example Agency, as it comes, for an IT team': [['index.html', 'Example Agency'], ['HANDOVER.md', 'www.example.gov.gh'], ['ggds/ggds.min.css', null]],
  'a district assembly with its own services and pages, put online by themselves': [['get-a-market-stall.html', '<li>your Ghana Card</li><li>your business name</li>'], ['index.html', 'What do you need from the assembly today?'], ['about.html', 'The metropolitan chief executive leads the assembly.'], ['index.html', 'Floods in Lamashegu']],
  'a hospital with its own colour and logo, on WordPress': [['wordpress-import.xml', 'Example Teaching Hospital'], ['ggds-site.json', '"theme": "#7a1fa2"'], ['ggds-site.json', '"logo": "assets/logo.svg"']],
  'a known institution, too light a colour, for a developer with Astro': [['astro.config.mjs', null], ['ggds-site.json', '"forms": "https://forms.nca.gov.gh/"'], ['ggds-site.json', '"live": true']],
};

/** Shows the field's step and opens every disclosure around it, in any version of the builder. */
async function reach(page: Page, id: string) {
  const el = page.locator(`#${id}`);
  if (await el.isVisible()) return el;
  const n = await el.evaluate((e) => e.closest('[data-step]')!.getAttribute('data-step'));
  await page.locator(`[data-goto="${n}"]`).click();
  await el.evaluate((e) => { for (let d = e.closest('details'); d; d = d.parentElement!.closest('details')) d.open = true; });
  return el;
}

/** Goes through one set of answers in the builder at base, downloads the website and returns its name and bytes. */
async function make(page: Page, base: string, acts: Act[]) {
  await page.goto(`${base}/builder.html`);
  for (const act of acts) {
    if (act[0] === 'fill') await (await reach(page, act[1])).fill(act[2]);
    else if (act[0] === 'check') await (await reach(page, act[1])).check();
    else if (act[0] === 'uncheck') await (await reach(page, act[1])).uncheck();
    else if (act[0] === 'select') await (await reach(page, act[1])).selectOption(act[2]);
    else if (act[0] === 'logo') await (await reach(page, 'wb-logo')).setInputFiles({ name: 'logo.svg', mimeType: 'image/svg+xml', buffer: LOGO });
    else {
      const list = page.locator(`[data-list="${act[1]}"]`);
      const button = page.locator(`[data-add="${act[1]}"]`);
      await reach(page, await list.getAttribute('id') as string);
      await button.evaluate((b) => { for (let d = b.closest('details'); d; d = d.parentElement!.closest('details')) d.open = true; });
      await button.click();
    }
  }
  await page.waitForTimeout(300); // the form redraws 150 ms after the last change
  await page.locator('a[href="#wb-step-get"]').click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my website' }).click();
  const file = await download;
  await expect(page.locator('#wb-done')).toBeVisible();
  return { name: file.suggestedFilename(), bytes: readFileSync((await file.path())!) };
}

test.describe('the builder\'s zip is the same for the same answers', () => {
  test.beforeEach(({ browserName }, info) => {
    test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'the zip is made by the same code in every browser: checked once');
  });
  test.setTimeout(120_000);

  for (const [name, acts] of Object.entries(SETS)) {
    test(name, async ({ browser }) => {
      const run = async (base: string) => {
        const context = await browser.newContext({ baseURL: base, acceptDownloads: true });
        try { return await make(await context.newPage(), base, acts); } finally { await context.close(); }
      };
      const made = await run(test.info().project.use.baseURL as string);
      const { readZip, makeZip } = await import(pathToFileURL(`${site}assets/builder/zip.js`).href);
      const zip = readZip(new Uint8Array(made.bytes)) as Record<string, Uint8Array>;
      const folder = made.name.replace(/\.zip$/, '');

      for (const [f, text] of SEES[name]!) {
        expect(zip[`${folder}/${f}`], f).toBeTruthy();
        if (text) expect(new TextDecoder().decode(zip[`${folder}/${f}`]), f).toContain(text);
      }
      if (name.includes('assembly')) expect(zip[`${folder}/jobs.html`]).toBeUndefined();

      // 1. The same website from @ggds/create's own code, from the settings the zip keeps.
      const { starterProject } = await import(pathToFileURL(`${root}packages/create/lib/starter.js`).href);
      const { normaliseSite } = await import(pathToFileURL(`${root}packages/create/lib/starter-site.js`).href);
      const saved = JSON.parse(new TextDecoder().decode(zip[`${folder}/ggds-site.json`]));
      const output = acts.find((a) => a[0] === 'check' && a[1].startsWith('wb-output-'))?.[1].slice('wb-output-'.length) ?? 'team';
      const stack = output === 'wordpress' ? 'wordpress' : output === 'developer' ? (acts.find((a) => a[0] === 'check' && a[1].startsWith('wb-stack-'))?.[1].slice('wb-stack-'.length) ?? 'next') : 'html';
      const project = starterProject({ version: saved.ggds, site: normaliseSite(saved), stack });
      const files: Record<string, string | Uint8Array> = { ...project.files };
      if (saved.logo) files[`${project.assetDir}${saved.logo.slice('assets/'.length)}`] = new Uint8Array(LOGO);
      if (project.ggds) {
        const list = JSON.parse(readFileSync(`${site}assets/builder/files.json`, 'utf8'));
        for (const f of list.files) files[f] = new Uint8Array(readFileSync(`${site}starter/${f}`));
      }
      const expected = makeZip(Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b))), { folder }) as Uint8Array;
      expect(Object.keys(zip).sort()).toEqual(Object.keys(readZip(expected)).sort());
      expect(Buffer.from(expected).equals(made.bytes), 'the zip is byte for byte @ggds/create\'s').toBe(true);

      // 2. The same answers in an earlier builder, when one is served.
      if (REFERENCE) {
        const old = await run(REFERENCE);
        expect(made.name).toBe(old.name);
        const before = readZip(new Uint8Array(old.bytes)) as Record<string, Uint8Array>;
        expect(Object.keys(zip).sort()).toEqual(Object.keys(before).sort());
        const differ = Object.keys(before).filter((f) => !Buffer.from(before[f]!).equals(Buffer.from(zip[f]!)));
        expect(differ).toEqual([]);
        expect(made.bytes.equals(old.bytes), 'the zip is byte for byte the earlier builder\'s').toBe(true);
        console.log(`${made.name}: ${Object.keys(zip).length} files, ${made.bytes.length} bytes, identical to ${REFERENCE}`);
      }
    });
  }
});
