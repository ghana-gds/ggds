// Tokens: every reference resolves, every approved colour pair meets its contrast minimum, and the default
// identity is the MoCDTI theme.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { DARK_SURFACE, GOLD, institutionColourProblems, institutionCss, institutionPalette } from '../../packages/tokens/institution.mjs';
import { contrast, cssName, flatten, loadTokens, resolveAll, withMode } from '../../packages/tokens/lib.mjs';

const file = fileURLToPath(new URL('../../packages/tokens/tokens.json', import.meta.url));
const source = loadTokens(file);
const tokens = resolveAll(flatten(source));
const value = (path) => tokens.get(path).resolved;
const darkSource = loadTokens(fileURLToPath(new URL('../../packages/tokens/tokens.dark.json', import.meta.url)));
const dark = withMode(flatten(source), darkSource);
const darkTokens = resolveAll(dark.tokens);
const darkValue = (path) => darkTokens.get(path).resolved;
const pairsFor = (mode) => source.$extensions.ggds.contrastPairs.filter((p) => !p.modes || p.modes.includes(mode));

test('every token has a type and every reference resolves', () => {
  for (const t of tokens.values()) {
    assert.ok(t.type, `${t.path.join('.')} has no $type`);
    assert.notEqual(t.resolved, undefined, `${t.path.join('.')} did not resolve`);
  }
});

test('every approved colour pair meets its minimum contrast', () => {
  const failures = pairsFor('light')
    .map((p) => ({ ...p, ratio: contrast(value(p.fg), value(p.bg)) }))
    .filter((p) => p.ratio < p.min)
    .map((p) => `${p.fg} on ${p.bg}: ${p.ratio.toFixed(2)}:1 < ${p.min}:1`);
  assert.deepEqual(failures, []);
});

test('dark mode: every colour pair meets the same minimum contrast', () => {
  const failures = pairsFor('dark')
    .map((p) => ({ ...p, ratio: contrast(darkValue(p.fg), darkValue(p.bg)) }))
    .filter((p) => p.ratio < p.min)
    .map((p) => `${p.fg} on ${p.bg}: ${p.ratio.toFixed(2)}:1 < ${p.min}:1`);
  assert.deepEqual(failures, []);
});

test('dark mode changes only colours and shadows, and only tokens the light mode has (or institution.text)', () => {
  for (const path of dark.changed) {
    assert.ok(/^(color|shadow)\./.test(path), path);
    assert.ok(tokens.has(path) || path === 'color.institution.text', `${path} is not in tokens.json`);
  }
});

test('dark mode on a section works: no light token refers to a token dark mode changes without changing it too', () => {
  // A custom property that refers to another is worked out where it is declared (:root). Under data-ggds-mode="dark"
  // on a section, a token left out of the dark block would keep the light value of what it refers to.
  for (const t of tokens.values()) {
    if (dark.changed.has(t.path.join('.'))) continue;
    for (let ref = t.ref; ref; ref = tokens.get(ref).ref) assert.ok(!dark.changed.has(ref), `${t.path.join('.')} refers to ${ref}, which dark mode changes: add it to tokens.dark.json`);
  }
});

test('the dark surface institution.mjs measures against is the lightest dark surface', () => {
  assert.equal(DARK_SURFACE, darkValue('color.surface.raised'));
  for (const s of ['default', 'sunken']) assert.ok(contrast(darkValue(`color.surface.${s}`), '#000000') <= contrast(DARK_SURFACE, '#000000'), s);
});

test('the light shade reads on every dark surface, keeps its hue, and is the default theme\'s token', () => {
  assert.equal(value('color.institution.light'), institutionPalette(value('color.brand.700')).light);
  for (const hex of ['#ca0a15', '#006e35', '#005f8f', '#767676', '#0808af', '#061f45', '#222164']) {
    const { light } = institutionPalette(hex);
    for (const s of ['default', 'sunken', 'raised']) assert.ok(contrast(light, darkValue(`color.surface.${s}`)) >= 4.5, `${hex} → ${light} on ${s}`);
  }
});

test('built tokens.css: dark mode only when asked for, and the light :root unchanged by it', () => {
  const css = readFileSync(new URL('../../packages/tokens/dist/tokens.css', import.meta.url), 'utf8');
  const root = css.match(/^:root \{[\s\S]*?\n\}/m)[0];
  assert.doesNotMatch(root, /color-scheme|institution-text/);
  assert.match(css, /:root\[data-ggds-mode="dark"\],\n\[data-ggds-mode="dark"\] \{\n  color-scheme: dark;/);
  assert.match(css, /@media \(prefers-color-scheme: dark\) \{\n  :root\[data-ggds-mode="auto"\],/);
  assert.doesNotMatch(css.replace(/@media \(prefers-color-scheme: dark\)[\s\S]*?\n\}\n/, ''), /data-ggds-mode="auto"/, 'auto is dark only inside the media query');
});

test('institution.mjs gold matches the flag gold token', () => {
  assert.equal(GOLD, value('color.flag.gold'));
});

test('the default institution colours are the MoCDTI theme', () => {
  const moc = institutionPalette(value('color.brand.700'));
  assert.equal(value('color.institution.default'), moc.accent);
  assert.equal(value('color.institution.deep'), moc.deep);
});

test('css names drop a trailing "default"', () => {
  assert.equal(cssName(['color', 'text', 'default']), '--ggds-color-text');
  assert.equal(cssName(['color', 'institution', 'deep']), '--ggds-color-institution-deep');
});

test('institution colour rule refuses colours too light for text on white', () => {
  assert.equal(institutionColourProblems('#0090d8').length, 1, 'the MoCDTI logo blue is 3.5:1');
  assert.equal(institutionColourProblems('red').length, 1);
  assert.deepEqual(institutionColourProblems('#005f8f'), []);
  assert.throws(() => institutionCss('#fcd116'));
});

test('the deep shade always carries white at 7:1 and gold at 4.5:1, and keeps the hue', () => {
  for (const hex of ['#ca0a15', '#006e35', '#005f8f', '#767676', '#0808af']) {
    const { deep } = institutionPalette(hex);
    assert.ok(contrast('#ffffff', deep) >= 7, `${hex} → ${deep}`);
    assert.ok(contrast(GOLD, deep) >= 4.5, `${hex} → ${deep}`);
  }
  assert.equal(institutionPalette('#061f45').deep, '#061f45', 'a colour that is already dark is used as it is');
});

test('built tokens.css zeroes durations under reduced motion', () => {
  const css = readFileSync(new URL('../../packages/tokens/dist/tokens.css', import.meta.url), 'utf8');
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*--ggds-motion-duration-base: 0ms/);
});

test('compat-site.css aliases point at existing GGDS properties', () => {
  const css = readFileSync(new URL('../../packages/tokens/dist/compat-site.css', import.meta.url), 'utf8');
  const names = new Set([...tokens.values()].map((t) => cssName(t.path)));
  for (const [, target] of css.matchAll(/var\((--ggds-[a-z0-9-]+)\)/g)) assert.ok(names.has(target), target);
});
