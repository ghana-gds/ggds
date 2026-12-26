// The national marks and the navy footer: the coat of arms is the real one, unchanged, as a file beside every copy of
// the stylesheet. The built files are read as they are served, so the tests check the output people get.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cssLinks } from './css-links.mjs';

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

test('the built CSS ships the arms in a marks folder beside it', builtCss, () => {
  assert.ok(existsSync(join(cssDist, 'marks', 'ghana-arms-mark.svg')), 'dist/marks/ghana-arms-mark.svg');
});

test('no drawn arms in a data URI, and ggds.css points at the mark files', builtCss, () => {
  const css = readFileSync(join(cssDist, 'ggds.css'), 'utf8');
  assert.doesNotMatch(css, /--ggds-(header|banner)-arms\s*:\s*[^;}]*data:/, 'the drawn arms are gone');
  assert.ok(css.includes('url("marks/ghana-arms-mark.svg")'), 'the arms are a file, not a data URI');
  assert.ok(!css.includes('ghana-seal-mask'), 'no cut-out of the seal');
});

// The downloads people make are checked where they are made: starter.test.mjs and create.test.mjs.
test('every place GGDS is built into has the files its stylesheets link to', builtSite, () => {
  for (const place of ['packages/css/dist', 'packages/django/src/ggds_django/static', 'packages/wordpress/ggds', 'packages/wordpress/ggds-switch', 'site']) {
    const { links, missing } = cssLinks(join(root, place));
    assert.ok(links > 0, `${place}: its stylesheets link to the arms`);
    assert.deepEqual(missing, [], place);
  }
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
