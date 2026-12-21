// Component CSS rules: only tokens for colour, only the documented breakpoints, everything in layers.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { COMPONENTS } from '../../packages/css/build.mjs';

const srcDir = new URL('../../packages/css/src/', import.meta.url);
const sources = [['base.css', readFileSync(new URL('base.css', srcDir), 'utf8')],
  ...readdirSync(new URL('components/', srcDir)).map((f) => [`components/${f}`, readFileSync(new URL(`components/${f}`, srcDir), 'utf8')])];
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

test('every component source file is in the build', () => {
  const files = readdirSync(new URL('components/', srcDir)).map((f) => f.replace(/\.css$/, '')).sort();
  assert.deepEqual([...COMPONENTS].sort(), files);
});

test('no raw colours in component CSS: tokens only', () => {
  for (const [name, css] of sources) {
    const raw = strip(css).match(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/gi);
    assert.equal(raw, null, `${name}: ${raw}`);
  }
});

test('media queries use only the breakpoint tokens (48rem, 64rem, 80rem; 36rem tall, and 35.99rem below it), user preferences or touch (hover: none)', () => {
  const allowed = /^\((min-width: (48|64|80)rem|max-width: (47|63|79)\.99rem|min-height: 36rem|max-height: 35\.99rem|prefers-reduced-motion: (reduce|no-preference)|prefers-color-scheme: dark|forced-colors: active|hover: none)\)$|^print$/;
  for (const [name, css] of sources) {
    // Conditions may be joined with "and", each one allowed on its own.
    for (const [, q] of strip(css).matchAll(/@media\s+([^{]+?)\s*\{/g)) for (const part of q.split(/\s+and\s+/)) assert.match(part, allowed, `${name}: @media ${q}`);
  }
});

// The hidden attribute is a utility of the same kind as visually hidden: it must hide whatever display a component or a
// site gives the element, so it is the one other rule allowed !important.
test('!important only in utilities (visually hidden, the hidden attribute, print); no raw z-index', () => {
  for (const [name, css] of sources) {
    const rules = strip(css).replace(/\.ggds-visually-hidden\s*\{[^}]*\}/g, '').replace(/\[hidden\]:not\(\[hidden="until-found"\]\)\s*\{\s*display:\s*none\s*!important;\s*\}/g, '').replace(/@media print\s*\{[\s\S]*?\n\}/g, '');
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
  // the picture-book scene on phones (well under 0.5 KB gzipped), then to 106 KB for dark mode: every colour token
  // carries its dark value, and the base styles draw their mask icons from @ggds/icons (12.3 KB gzipped in all).
  // then to 118 KB for the reworked buttons, cards, notices, tags and tables (13.4 KB gzipped in all).
  // then to 133 KB for the reworked form controls, the drawn radios and checkboxes and the file upload (14.6 KB gzipped in all).
  // then to 144 KB for the flat key figures, meter, progress, steps, task list and timeline, and the step-by-step guide (15.4 KB gzipped in all).
  // then to 156 KB for dialogs with a close button and closing motion, the sheet, toasts and the reworked disclosures (16.4 KB gzipped in all).
  // then to 160 KB for the search form with suggestions and recent searches (17.0 KB gzipped in all).
  // then to 168 KB for quieter navigation, the floating cookie banner and the header script (17.7 KB gzipped in all).
  // Sites can load only the components they use.
  assert.ok(css.length < 168_000, `ggds.css is ${css.length} bytes`);
  // What a phone downloads: the whole minified stylesheet, gzipped. 11.5 KB at 0.5.0; this guards the real cost.
  const min = readFileSync(new URL('../../packages/css/dist/ggds.min.css', import.meta.url));
  const gz = gzipSync(min, { level: 9 }).length;
  assert.ok(gz < 18_100, `ggds.min.css is ${gz} bytes with gzip`);
});

test('the layout file is in the utilities layer and core.css declares every layer', () => {
  const dist = new URL('../../packages/css/dist/', import.meta.url);
  assert.match(readFileSync(new URL('components/layout.css', dist), 'utf8'), /@layer ggds\.utilities \{/);
  assert.match(readFileSync(new URL('components/card.css', dist), 'utf8'), /@layer ggds\.components \{/);
  assert.match(readFileSync(new URL('core.css', dist), 'utf8'), /@layer ggds\.base, ggds\.components, ggds\.utilities;/);
});

// WCAG 2.2.2 (Pause, Stop, Hide): anything that moves on its own must stop within 5 seconds, or have a pause
// button. GGDS has no pause buttons, so nothing may repeat for ever. (The browser tests also time it.) One exception:
// the busy button's spinner, which turns only while people wait for something they started (a payment, an upload) and
// cannot act meanwhile. WCAG counts that as essential: without it the page looks frozen. It stops under reduced motion.
const SPINNER = /animation:\s*ggds-button-spin\s+\d+ms\s+linear\s+infinite;/;
const loops = (name, css) => (name === 'components/button.css' ? css.replace(SPINNER, '') : css);
test('the busy spinner is the only loop, and reduced motion stops it', () => {
  const button = strip(sources.find(([name]) => name === 'components/button.css')[1]);
  assert.match(button, SPINNER);
  const reduced = button.slice(button.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(reduced, /\[data-state="busy"\]::before\s*\{\s*animation:\s*none;/);
});

test('no animation repeats for ever', async () => {
  const { homeCss } = await import('../../docs/home.mjs');
  const docs = [...readdirSync(new URL('../../docs/css/', import.meta.url)).map((f) => [`docs/css/${f}`, readFileSync(new URL(`../../docs/css/${f}`, import.meta.url), 'utf8')]),
    ...['examples.css', 'exit-bar.css', 'example-sites.css'].map((f) => [`docs/${f}`, readFileSync(new URL(`../../docs/${f}`, import.meta.url), 'utf8')]),
    ['docs/home.mjs', homeCss([{ slug: 'a', shortName: 'A', accent: '#005f8f', deep: '#004466' }])]];
  for (const [name, css] of [...sources, ...docs]) assert.doesNotMatch(loops(name, strip(css)), /\binfinite\b/, name);
});
