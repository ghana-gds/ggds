// The line between the documentation and GGDS, measured in the browser on every documentation page, at 1440 and 390
// pixels wide:
// - font scope: no element that belongs to a GGDS component computes the docs font ("GGDS Docs Sans");
// - boundary: no rule of the documentation's stylesheets applies to an element that belongs to a GGDS component.
//   (What a GGDS part inherits from the text around it, such as the size of a smaller line, is context, as on any
//   website; the docs font is the one inherited style that is checked, above.)
//
// Which element belongs to what: an element belongs to the nearest element, itself or above it, with a ggds- class or
// a class of the documentation's own (docs-, and the older home- and wb prefixes of the homepage and the website
// builder). If that one has a documentation class, the element is the documentation's own (the docs marked it, such as a
// GGDS table it uses for its own reference, docs-table). If it has only ggds- classes, it belongs to a GGDS
// component, and the documentation must leave it exactly as GGDS draws it. Elements with neither above them are the
// page's own frame.
//
// On the index pages, every card's live preview (docs/previews.mjs) is loaded first, so its GGDS markup is measured too.
//
// Left out: the docs-reset layer, whose one rule gives GGDS elements GGDS's own font at the lowest priority (the
// font check covers it); and rules that only say a [hidden] element is not displayed, which is what the attribute means.
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PAGES } from './pages.ts';
import { loadAllPreviews } from './previews.ts';

const site = fileURLToPath(new URL('../../site/', import.meta.url));
const DOCS_PAGES = PAGES.filter((p) => readFileSync(`${site}${p.slice(1)}`, 'utf8').includes('assets/docs.js"'));
// The documentation's own stylesheets.
const DOCS_SHEET = /\/assets\/(docs[a-z-]*\.css|home\.css|showcase-tiles\.css|spots\.css|builder\/builder\.css)$/;

test.describe('the documentation leaves GGDS components alone', () => {
  test.beforeEach(({ browserName }, info) => {
    test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'measured once, in Chromium, at two widths');
  });
  test.describe.configure({ mode: 'parallel' });

  for (const path of DOCS_PAGES) {
    test(`font scope and boundary: ${path}`, async ({ page }) => {
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        // The index pages' live previews are GGDS markup too: measured with every one of them in.
        await loadAllPreviews(page);
        await page.waitForTimeout(100);
        const report = await page.evaluate((docsSheet) => {
          const re = new RegExp(docsSheet);
          const owner = (el: Element) => {
            for (let e: Element | null = el; e; e = e.parentElement) {
              const c = [...e.classList];
              if (c.some((x) => /^(docs-|home-|wb$|wb__|wb-)/.test(x))) return 'docs';
              if (c.some((x) => x.startsWith('ggds-'))) return 'ggds';
            }
            return 'frame';
          };
          const ggds = [...document.querySelectorAll('body *')].filter((el) => owner(el) === 'ggds');
          const name = (el: Element) => {
            const path: string[] = [];
            for (let e: Element | null = el; e && e !== document.body && path.length < 3; e = e.parentElement) path.unshift(`${e.tagName.toLowerCase()}${e.classList.length ? `.${[...e.classList].join('.')}` : ''}`);
            return path.join(' > ');
          };
          const font = ggds.filter((el) => /GGDS Docs Sans/i.test(getComputedStyle(el).fontFamily)).map(name);
          // Every style rule of the docs stylesheets that is in force at this width, its states (hover, focus) and
          // pseudo-elements taken as the element itself.
          const selectors: string[] = [];
          const visit = (rules: CSSRuleList) => {
            for (const r of rules) {
              if (r instanceof CSSLayerBlockRule) { if (r.name !== 'docs-reset') visit(r.cssRules); continue; }
              if (r instanceof CSSMediaRule) { if (matchMedia(r.media.mediaText).matches) visit(r.cssRules); continue; }
              if (r instanceof CSSSupportsRule) { if (CSS.supports(r.conditionText)) visit(r.cssRules); continue; }
              if (r instanceof CSSStyleRule) {
                if (/\[hidden\]$/.test(r.selectorText.trim()) && r.style.length === 1 && r.style.getPropertyValue('display') === 'none') continue;
                for (const part of r.selectorText.split(/,(?![^(]*\))/)) {
                  selectors.push(part.replace(/::?(hover|focus-visible|focus-within|focus|visited|active|before|after|marker|placeholder|selection|-webkit-details-marker)\b/g, '').trim() || '*');
                }
              }
            }
          };
          const sheets = [...document.styleSheets].filter((s) => s.href && re.test(new URL(s.href).pathname));
          for (const s of sheets) visit(s.cssRules);
          const applied: string[] = [];
          for (const sel of selectors) {
            let hits: Element[] = [];
            try { hits = ggds.filter((el) => el.matches(sel)); } catch { continue; }
            if (hits.length) applied.push(`${sel} → ${hits.length} GGDS element(s), first ${name(hits[0])}`);
          }
          return { checked: ggds.length, sheets: sheets.length, font, applied };
        }, DOCS_SHEET.source);
        expect(report.sheets, `${width}px: the page loads the documentation's stylesheet`).toBeGreaterThan(0);
        expect(report.font, `${width}px: GGDS elements in the docs font`).toEqual([]);
        expect(report.applied, `${width}px: docs rules that apply to GGDS elements (${report.checked} checked)`).toEqual([]);
      }
    });
  }
});
