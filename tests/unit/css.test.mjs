// Component CSS rules: only tokens for colour, only the documented breakpoints, everything in layers.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { BUNDLES, COMPONENTS } from '../../packages/css/build.mjs';
import { for10px, scopeBase, scopeSelector, strengthen } from '../../packages/css/embed.mjs';

const srcDir = new URL('../../packages/css/src/', import.meta.url);
const sources = [['base.css', readFileSync(new URL('base.css', srcDir), 'utf8')],
  ...['components', ...Object.values(BUNDLES).map((b) => b.dir)].flatMap((d) => readdirSync(new URL(`${d}/`, srcDir)).map((f) => [`${d}/${f}`, readFileSync(new URL(`${d}/${f}`, srcDir), 'utf8')]))];
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

test('every component source file is in the build', () => {
  const files = readdirSync(new URL('components/', srcDir)).map((f) => f.replace(/\.css$/, '')).sort();
  assert.deepEqual([...COMPONENTS].sort(), files);
});

test('every opt-in source file is in its bundle (ggds-app.css, ggds-motion.css), and none is in ggds.css', () => {
  for (const [file, { dir, parts }] of Object.entries(BUNDLES)) {
    const files = readdirSync(new URL(`${dir}/`, srcDir)).map((f) => f.replace(/\.css$/, '')).sort();
    assert.deepEqual([...parts].sort(), files, file);
    for (const c of parts) assert.ok(!COMPONENTS.includes(c), `${c} is opt-in: it belongs in ${file} only`);
  }
});

test('no raw colours in component CSS: tokens only', () => {
  for (const [name, css] of sources) {
    const raw = strip(css).match(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/gi);
    assert.equal(raw, null, `${name}: ${raw}`);
  }
});

test('media queries use only the breakpoint tokens (48rem, 64rem, 80rem; 36rem tall, and 35.99rem below it) or user preferences', () => {
  const allowed = /^\((min-width: (48|64|80)rem|max-width: (47|63|79)\.99rem|min-height: 36rem|max-height: 35\.99rem|prefers-reduced-motion: (reduce|no-preference)|forced-colors: active)\)$|^print$/;
  for (const [name, css] of sources) {
    // Conditions may be joined with "and", each one allowed on its own.
    for (const [, q] of strip(css).matchAll(/@media\s+([^{]+?)\s*\{/g)) for (const part of q.split(/\s+and\s+/)) assert.match(part, allowed, `${name}: @media ${q}`);
  }
});

test('!important only in utilities (visually hidden, print); no raw z-index', () => {
  for (const [name, css] of sources) {
    const rules = strip(css).replace(/\.ggds-visually-hidden\s*\{[^}]*\}/g, '').replace(/@media print\s*\{[\s\S]*?\n\}/g, '');
    assert.doesNotMatch(rules, /!important/, name);
    for (const [, v] of strip(css).matchAll(/z-index:\s*([^;]+);/g)) assert.match(v, /^var\(--ggds-layer-/, `${name}: z-index ${v}`);
  }
});

test('ggds.css puts base, components and layout in cascade layers, in that order', () => {
  const css = readFileSync(new URL('../../packages/css/dist/ggds.css', import.meta.url), 'utf8');
  assert.match(css, /@layer ggds\.base, ggds\.components, ggds\.utilities;/);
  assert.ok(css.indexOf('@layer ggds.components {') < css.indexOf('@layer ggds.utilities {'));
  // 80 KB before minifying (about 10 KB minified and gzipped, what a phone downloads). Raised from 60 KB for key
  // figures, progress, timeline, meter, steps and page heading, to 75 KB for the layout classes (about 1 KB gzipped),
  // then to 80 KB for the back link, side navigation, contents list, language switcher, character count, phase banner
  // and cookie banner, then to 86 KB for the task list, password input, code input, dialog, timeout warning and input
  // prefix and suffix (about 1 KB gzipped), then to 88 KB for the feedback component (about 0.5 KB gzipped), then to
  // 94 KB for the scroll effects (motion.css, under 2 KB gzipped), then to 98 KB for tables that stack into cards on
  // phones and scenes that build as they rise on phones instead of pinning (about 0.5 KB gzipped), then to 102 KB for
  // the picture-book scene on phones (well under 0.5 KB gzipped), then to 106.5 KB for dark mode (its token block and
  // the institution fallbacks: about 0.4 KB gzipped), then to 110 KB at 0.7.0 for the page-ground and banner tokens,
  // the header that measures whether its sections fit (about 1.9 KB), and the column, one-line cluster and closing
  // grid layouts (under 0.1 KB gzipped), then to 111 KB for the light page heading and card drawings (under 0.3 KB
  // gzipped), then to 113 KB for search suggestions (about 0.2 KB gzipped), then to 117.5 KB for the list filter and the
  // story, the filters above a list and the items in it (about 0.4 KB gzipped), then to 119 KB for steps as a list, one
  // under another, for what to do on a task page (about 0.3 KB gzipped), then to 121 KB for the focus band on current links, the tab
  // bar that scrolls in large text and the progress bar in contrast themes (#53; about 0.1 KB gzipped), then to 121.5 KB for
  // the gap under a legend in a column fieldset (a few bytes gzipped), then to 122.5 KB for long preformatted text that
  // scrolls in its own box, full-size links in stacked tables' row headings (#2) and room for the tab bar under a
  // focused element (#7; about 0.1 KB gzipped together). The 0.7.0 app parts (sheet, app bar, action bar, install card) are in
  // ggds-app.css, not here. Sites can load only the components they use.
  assert.ok(css.length < 122_500, `ggds.css is ${css.length} bytes`);
  // What a phone downloads: the whole minified stylesheet, gzipped. 11.5 KB at 0.5.0; this guards the real cost.
  // 12.5 KB at 0.6.2, then 12.55 KB at 0.7.0 for the 48px form fields and the header and footer logos kept on white
  // in dark mode (about 20 bytes gzipped), then 12.9 KB for the list filter and the story (370 bytes gzipped), then 13.05 KB for steps as a list (about 150
  // bytes gzipped), then 13.2 KB for the focus band on current links, the tab bar in large text and the progress bar in
  // contrast themes (#53; about 125 bytes gzipped), then 13.3 KB for preformatted text in its own box, full-size
  // links in stacked tables' row headings (#2) and room for the tab bar under a focused element (#7; about 100 bytes
  // gzipped together).
  const min = readFileSync(new URL('../../packages/css/dist/ggds.min.css', import.meta.url));
  const gz = gzipSync(min, { level: 9 }).length;
  assert.ok(gz < 13_300, `ggds.min.css is ${gz} bytes with gzip`);
});

test('ggds-app.css, which only sites in the app frame load, stays small', () => {
  // 1.6 KB with gzip at 0.7.0 (app bar, row, sheet, action bar, install card). Raise only with the reason here.
  const gz = gzipSync(readFileSync(new URL('../../packages/css/dist/ggds-app.min.css', import.meta.url)), { level: 9 }).length;
  assert.ok(gz < 2_000, `ggds-app.min.css is ${gz} bytes with gzip`);
});

test('the layout file is in the utilities layer and core.css declares every layer', () => {
  const dist = new URL('../../packages/css/dist/', import.meta.url);
  assert.match(readFileSync(new URL('components/layout.css', dist), 'utf8'), /@layer ggds\.utilities \{/);
  assert.match(readFileSync(new URL('components/card.css', dist), 'utf8'), /@layer ggds\.components \{/);
  assert.match(readFileSync(new URL('core.css', dist), 'utf8'), /@layer ggds\.base, ggds\.components, ggds\.utilities;/);
});

// WCAG 2.2.2 (Pause, Stop, Hide): anything that moves on its own must stop within 5 seconds, or have a pause
// button. GGDS has no pause buttons, so nothing may repeat for ever. (The browser tests also time it.)
test('no animation repeats for ever', async () => {
  const { homeCss } = await import('../../docs/home.mjs');
  const docs = [...readdirSync(new URL('../../docs/css/', import.meta.url)).map((f) => [`docs/css/${f}`, readFileSync(new URL(`../../docs/css/${f}`, import.meta.url), 'utf8')]),
    ...['examples.css', 'exit-bar.css', 'example-sites.css'].map((f) => [`docs/${f}`, readFileSync(new URL(`../../docs/${f}`, import.meta.url), 'utf8')]),
    ['docs/home.mjs', homeCss([{ slug: 'a', shortName: 'A', accent: '#005f8f', deep: '#004466' }])]];
  for (const [name, css] of [...sources, ...docs]) assert.doesNotMatch(strip(css), /\binfinite\b/, name);
});

// ggds-embed.css: GGDS parts on a website not built with GGDS. tests/browser/embed.spec.ts checks how it looks.
test('ggds-embed.css has no layers, and no rule for the website\'s own elements', () => {
  for (const file of ['ggds-embed.css', 'ggds-embed-10px.css']) {
    const css = strip(readFileSync(new URL(`../../packages/css/dist/${file}`, import.meta.url), 'utf8'));
    assert.doesNotMatch(css, /@layer/, file);
    for (const [, list, body] of css.matchAll(/(?:^|[{};])\s*([^{};@]+)\{([^{}]*)/g)) {
      if (/^\s*(from|to|[\d.]+%)/.test(list)) continue;
      // The tokens: variables with names of their own, which change nothing by themselves.
      if (list.trim() === ':root' && body.split(';').every((d) => !d.trim() || d.trim().startsWith('--ggds-'))) continue;
      assert.match(list, /ggds-/, `${file}: "${list.trim()}" reaches the website's own elements`);
    }
    // About 14 KB with gzip at 0.7.1, from 13.3 KB for ggds.min.css. Raise only with the reason here.
    const gz = gzipSync(readFileSync(new URL(`../../packages/css/dist/${file.replace('.css', '.min.css')}`, import.meta.url)), { level: 9 }).length;
    assert.ok(gz < 14_600, `${file} is ${gz} bytes with gzip, minified`);
  }
});

test('ggds-embed.css: how its rules are made from ggds.css\'s', () => {
  assert.equal(for10px('.a { margin: -0.5rem 1rem; width: 48px; } @media (min-width: 48rem) { .a { gap: .25rem; } } @container (min-width: 30rem) { .b { top: 0; } }'),
    '.a { margin: -0.8rem 1.6rem; width: 48px; } @media (min-width: 48rem) { .a { gap: 0.4rem; } } @container (min-width: 48rem) { .b { top: 0; } }');
  assert.equal(strengthen('.a, .b:is(.c, .d)::before { top: 0; } @keyframes x { from { top: 0; } 50% { top: 1px; } }'),
    '.a:not(.ggds-0.ggds-0), .b:is(.c, .d):not(.ggds-0.ggds-0)::before { top: 0; } @keyframes x { from { top: 0; } 50% { top: 1px; } }');
  assert.equal(strengthen('a::before { top: 0; }', { plain: true }),
    'a::before, a:where(:not([class]), [class^="ggds-"], [class*=" ggds-"]):not(.ggds-0.ggds-0)::before { top: 0; }');
  assert.throws(() => strengthen('.a { &:hover { top: 0; } }'), /nested/);
  assert.match(scopeSelector('a:visited'), /^a:where\(.*\):where\(:visited\)$/);
  assert.throws(() => scopeSelector('.other'), /cannot scope/);
  assert.doesNotMatch(scopeBase(readFileSync(new URL('base.css', srcDir), 'utf8')), /scroll-behavior|background/);
});
