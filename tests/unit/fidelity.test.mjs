// The fidelity pass (DESIGN-FIDELITY.md, 21 December 2026): the real coat of arms and the seal mask, the navy
// footer's tokens, and the documentation pages without their drawn mark, appearance control and feedback panel.
// The built files are read as they are served, like tests/unit/showcase.test.mjs, so the tests check the output
// people get. Written from the design, not from the code: before the pass they fail.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const cssDist = join(root, 'packages', 'css', 'dist');
const builtCss = { skip: !existsSync(join(cssDist, 'ggds.css')) && 'run pnpm run build' };
const builtSite = { skip: !existsSync(join(root, 'site', 'index.html')) && 'run pnpm run build' };

test('the coat of arms mark is the real arms, not the drawn shield', () => {
  const svg = read('packages/icons/marks/ghana-arms-mark.svg');
  assert.match(svg, /viewBox="0 0 720 600"/, 'the arms are drawn on the 720 by 600 grid');
  assert.ok((svg.match(/<path/g) ?? []).length >= 200, 'the arms have 200 or more paths');
  assert.ok(Buffer.byteLength(svg) > 20_000, `the arms are more than 20 KB (${Buffer.byteLength(svg)} bytes)`);
  // The real artwork, byte for byte: nothing rounded, redrawn or simplified (a rounded copy came out garbled).
  assert.equal(svg, read('packages/icons/marks/ghana-arms.svg'), 'ghana-arms-mark.svg is ghana-arms.svg unchanged');
});

test('no cut-out copy of the seal: the footer shows the arms file itself', () => {
  // A one-colour cut-out lost the star and the motto (21 December 2026). Nothing derived from the arms may ship.
  assert.ok(!existsSync(join(root, 'packages/icons/marks/ghana-seal-mask.svg')), 'ghana-seal-mask.svg is gone');
  const footer = read('packages/css/src/components/footer.css');
  assert.match(footer, /\.ggds-footer::before\s*\{[^}]*url\("marks\/ghana-arms-mark\.svg"\)/, 'the footer watermark is the arms file');
  assert.doesNotMatch(footer, /mask\s*:/, 'the footer watermark is not a mask');
});

test('the built CSS ships the arms and the seal mask in a marks folder beside it', builtCss, () => {
  assert.ok(existsSync(join(cssDist, 'marks', 'ghana-arms-mark.svg')), 'dist/marks/ghana-arms-mark.svg');
});

test('no drawn arms in a data URI, and ggds.css points at the mark files', builtCss, () => {
  const css = readFileSync(join(cssDist, 'ggds.css'), 'utf8');
  assert.doesNotMatch(css, /--ggds-(header|banner)-arms\s*:\s*[^;}]*data:/, 'the drawn arms are gone');
  assert.ok(css.includes('url("marks/ghana-arms-mark.svg")'), 'the arms are a file, not a data URI');
  assert.ok(!css.includes('ghana-seal-mask'), 'no cut-out of the seal');
});

test('a component stylesheet points at the marks folder beside it', builtCss, () => {
  const header = readFileSync(join(cssDist, 'components', 'header.css'), 'utf8');
  assert.ok(header.includes('url("../marks/ghana-arms-mark.svg")'), 'header.css: ../marks/ghana-arms-mark.svg');
  assert.ok(!header.includes('url("marks/'), 'header.css: no URL that would resolve against the wrong file');
});

// A custom property's value, from a stylesheet.
const declaration = (css, name) => css.match(new RegExp(`${name}\\s*:\\s*([^;}]+)`))?.[1].trim();
// Every colour in a value: plain (#00334d), or written for both schemes (light-dark(#00334d, #00334d)).
const colourValues = (value) => (value.match(/^light-dark\(([\s\S]*)\)$/)?.[1] ?? value)
  .split(',').map((part) => part.trim().replace(/^['"]|['"]$/g, '').toLowerCase());

test('the footer tokens are the navy footer\'s, the same in both schemes', builtCss, () => {
  const css = readFileSync(join(cssDist, 'ggds.css'), 'utf8');
  // Learn the format from a token that is already there: a custom property, maybe light-dark(light, dark).
  assert.ok(declaration(css, '--ggds-color-link'), 'tokens are written as custom properties');
  for (const [name, wanted] of [
    ['--ggds-color-footer-bg', '#00334d'],
    ['--ggds-color-footer-link', '#dceff9'],
  ]) {
    const value = declaration(css, name);
    assert.ok(value, `${name} is defined`);
    for (const colour of colourValues(value)) assert.equal(colour, wanted, `${name}: ${colour}`);
  }
});

test('the documentation pages have no drawn mark, appearance control or feedback panel', builtSite, () => {
  const gone = ['ggds-header__monogram', 'data-docs-appearance', 'class="ggds-container docs-top"', 'docs-feedback',
    'docs-showcase__kind', 'docs-showcase__bar', 'aria-label="GGDS in numbers"'];
  for (const page of ['index.html', 'components/button.html']) {
    const html = readFileSync(join(root, 'site', page), 'utf8');
    for (const text of gone) assert.ok(!html.includes(text), `${page}: ${text}`);
  }
  const button = readFileSync(join(root, 'site', 'components', 'button.html'), 'utf8');
  for (const text of ['ggds-breadcrumbs', '<details class="ggds-disclosure docs-example__code"']) {
    assert.ok(!button.includes(text), `components/button.html: ${text}`);
  }
});

test('theme-pref.js no longer reads or writes the institution choice', () => {
  const js = read('docs/theme-pref.js');
  const clear = /removeItem\(\s*['"]ggds-docs-theme['"]\s*\)/;
  assert.match(js, clear, 'it clears the old choice once');
  assert.ok(!js.replace(clear, '').includes('ggds-docs-theme'), 'no other use of ggds-docs-theme');
});
