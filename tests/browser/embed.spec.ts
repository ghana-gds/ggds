// ggds-embed.css: GGDS parts on a website not built with GGDS. Every example must look exactly as it does with
// ggds.css, the website's own elements must not change, and a page builder's rules must not change GGDS's parts.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { PAGES } from './pages';

const dist = (f: string) => readFileSync(fileURLToPath(new URL(`../../packages/css/dist/${f}`, import.meta.url)), 'utf8');
const TEN = 'html { font-size: 62.5%; }\n';
// What page builders write for a whole website: outside any layer, for plain elements.
const BUILDER = `
  body { font: italic 300 14px/2.2 Georgia, serif; color: rgb(128, 0, 128); letter-spacing: 1px; text-transform: uppercase; }
  h1, h2, h3, h4, h5, h6 { font-size: 11px; font-weight: 300; color: rgb(255, 0, 0); margin: 50px; }
  p { margin: 0 0 40px; font-size: 11px; }
  a { color: rgb(255, 0, 0); text-decoration: none; }
  a:hover, a:focus, .content a, .content a:visited { color: rgb(0, 128, 0); text-decoration: none; }
  button, input, select, textarea { color: rgb(255, 0, 0); }
`;

// The examples that use ggds.css alone: the app frame's parts and the scroll effects have stylesheets of their own.
const EXAMPLES = PAGES.filter((p) => p.startsWith('/examples/') && !/^\/examples\/(patterns|react|tutorial)\//.test(p) && !p.includes('/links/')
  // Draws a focused field with the documentation's own CSS, which is in a layer.
  && p !== '/examples/field/6-states.html'
  // Sizes its file names with the documentation's own ".ggds-main :not(pre) > code", the kind of rule these files are made to beat.
  && p !== '/examples/illustration/4-all.html');

// The website's own margin: ggds.css takes the page's away, and ggds-embed.css leaves it alone.
const PAGE = 'body { margin: 0; }\n';
const OWN = ['ggds-embed.css', dist('ggds-embed.css')] as const;
const OWN_10PX = ['ggds-embed-10px.css, where 1rem is 10px', TEN + dist('ggds-embed-10px.css')] as const;

const PARTS = ':is([class*="ggds-"], [class*="ggds-"] *):not(html, body, svg *, html > body > :not([class]))';

/**
 * Swap the page's ggds.css for this CSS, and list every computed style that is then different, of every element and
 * of what is drawn before and after it. Done in the page, with no reload. A size worked out from a multiplied rem can
 * differ in its last decimals. The insides of a drawing are left out: their shapes inherit all they have.
 */
const compare = async (page: Page, css: string, only = PARTS) => {
  await page.route('**/embed-test.css', (route) => route.fulfill({ contentType: 'text/css', body: PAGE + css }));
  const different = await page.evaluate(async (only) => {
    const link = document.querySelector<HTMLLinkElement>('link[href$="/assets/ggds.css"]');
    if (!link) return ['the page has no ggds.css'];
    const read = () => [...document.body.querySelectorAll(only)].flatMap((el) => ['', '::before', '::after'].flatMap((pseudo) => {
      const s = getComputedStyle(el, pseudo || null);
      if (pseudo && s.content === 'none') return [];
      return [{ name: `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}${pseudo}`, style: new Map([...s].filter((p) => !p.startsWith('--')).map((p) => [p, s.getPropertyValue(p)])) }];
    }));
    const numbers = /-?\d+(?:\.\d+)?(?:e-?\d+)?/g;
    const same = (a: string, b: string) => a === b || (a.replace(numbers, '#') === b.replace(numbers, '#')
      && (a.match(numbers) ?? []).every((n, i) => Math.abs(Number(n) - Number((b.match(numbers) ?? [])[i])) < 0.1));
    const before = read();
    // In the same place, so a theme after it still counts.
    await new Promise((done) => { link.onload = done; link.href = '/embed-test.css'; });
    const after = read();
    if (after.length !== before.length) return [`${before.length} styled parts, then ${after.length}`];
    return before.flatMap((b, i) => [...b.style].filter(([p, v]) => !same(v, after[i]!.style.get(p) ?? '')).map(([p, v]) => `${b.name} ${p}: ${v} → ${after[i]!.style.get(p)}`));
  }, only);
  await page.unroute('**/embed-test.css');
  return different;
};

// Nothing may be part-way through a change when it is measured.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const usesGgdsAlone = async (page: Page) => (await page.locator('link[href*="ggds-app.css"], link[href*="ggds-motion.css"]').count()) === 0;

for (const [name, css] of [OWN, OWN_10PX]) {
  test(`${name}: every example looks as it does with ggds.css`, async ({ page }) => {
    test.setTimeout(240_000);
    const different: string[] = [];
    let checked = 0;
    for (const path of EXAMPLES) {
      await page.goto(path);
      if (!(await usesGgdsAlone(page))) continue;
      checked++;
      different.push(...(await compare(page, css)).map((d) => `${d} (${path})`));
    }
    expect(checked).toBeGreaterThan(80);
    expect(different.slice(0, 40), `${different.length} differences`).toEqual([]);
  });
}

test('a page builder\'s rules for links, headings and text do not change GGDS\'s parts', async ({ page }) => {
  test.setTimeout(240_000);
  const different: string[] = [];
  for (const path of EXAMPLES) {
    await page.goto(path);
    if (!(await usesGgdsAlone(page))) continue;
    // In a builder's own section, whose class its rules for links use.
    await page.evaluate(() => document.body.classList.add('content'));
    // The builder's CSS comes first, as the documentation says to load them. Only parts: text in none is the website's.
    different.push(...(await compare(page, `${BUILDER}${OWN[1]}`, '[class*="ggds-"]:not(html, body, svg *)')).map((d) => `${d} (${path})`));
  }
  expect(different.slice(0, 40), `${different.length} differences`).toEqual([]);
});

for (const [name, css] of [OWN, OWN_10PX]) {
  test(`${name} changes nothing on the page that is not GGDS's`, async ({ page }) => {
    await page.goto('/examples/button/1-variants.html');
    const changed = await page.evaluate(({ css, builder }) => {
      for (const s of document.styleSheets) while (s.cssRules.length) s.deleteRule(0);
      document.documentElement.classList.add('ggds-js-enabled'); // as @ggds/js does
      document.body.innerHTML = `<div class="builder"><h1>A page</h1><p>Text with <a href="/x">a link</a> and <code>code</code>.</p><ul><li>One</li></ul>
        <table><tr><td>1</td></tr></table><pre>x</pre><form><input><select></select><textarea></textarea><button>Go</button></form><svg></svg><img alt=""></div>
        <p class="ggds-tag">GGDS</p>`;
      const read = () => [document.documentElement, document.body, ...document.querySelectorAll('.builder, .builder *')].map((el) => {
        const s = getComputedStyle(el);
        return [el.tagName, new Map([...s].filter((p) => !p.startsWith('--') && !/^(block-size|height|perspective-origin|transform-origin)$/.test(p)).map((p) => [p, s.getPropertyValue(p)]))] as const;
      });
      const sheet = document.styleSheets[0]!;
      const add = (text: string) => { const n = new CSSStyleSheet(); n.replaceSync(text); for (const r of n.cssRules) sheet.insertRule(r.cssText, sheet.cssRules.length); };
      add(builder);
      const before = read();
      add(css);
      const after = read();
      return before.flatMap(([tag, style], i) => [...style].filter(([p, v]) => after[i]![1].get(p) !== v).map(([p, v]) => `${tag} ${p}: ${v} → ${after[i]![1].get(p)}`));
    }, { css: css.replace(TEN, ''), builder: (css.startsWith(TEN) ? TEN : '') + BUILDER });
    expect(changed).toEqual([]);
  });
}
