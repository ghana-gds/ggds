// The CSS side of the rework, from DESIGN.md sections 2 and 3: the scheme rules, the chrome icons as masks, and the
// quiet rules every component keeps (no shadows, no accent bars, no physical properties, and so on). Every rule's
// checker is proved by a small CSS string that breaks it: a checker that cannot fail proves nothing.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { COMPONENTS } from '../../packages/css/build.mjs';

const src = new URL('../../packages/css/src/', import.meta.url);
const base = readFileSync(new URL('base.css', src), 'utf8');
const components = readdirSync(new URL('components/', src)).filter((f) => f.endsWith('.css')).sort()
  .map((f) => [f, readFileSync(new URL(`components/${f}`, src), 'utf8')]);
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
/** Every rule as { selector, body }, including the rules inside @media blocks. */
const rules = (css) => [...strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map(([, selector, body]) => ({ selector: selector.trim().replace(/\s+/g, ' '), body }));
const everyComponent = (check) => components.flatMap(([name, css]) => check(name, css).map((problem) => `${name}: ${problem}`));

test('base.css holds the four scheme rules', () => {
  const expected = [
    [':root', 'light'],
    [':root[data-ggds-scheme="auto"]', 'light dark'],
    ['[data-ggds-scheme="dark"]', 'dark'],
    ['[data-ggds-scheme="light"]', 'light'],
  ];
  for (const [selector, scheme] of expected) {
    const bodies = rules(base).filter((r) => r.selector.replace(/'/g, '"') === selector).map((r) => r.body).join(';');
    assert.ok(bodies, `base.css has no rule for ${selector}`);
    assert.match(bodies, new RegExp(`(?:^|;)\\s*color-scheme\\s*:\\s*${scheme}\\s*(?:;|$)`), `${selector}: ${bodies}`);
  }
});

// DESIGN.md 3.2: the chrome icons every stack draws the same way.
const CHROME_ICONS = ['arrow-right', 'arrow-left', 'chevron-right', 'chevron-down', 'external', 'info', 'success', 'warning', 'danger', 'check', 'close', 'search', 'menu'];

test('base.css defines every chrome icon as a URL-encoded SVG mask', () => {
  // The source names each icon (url("ggds-icon:<name>")); the build draws it from @ggds/icons into dist/base.css.
  for (const icon of CHROME_ICONS) assert.match(base, new RegExp(`--ggds-icon-${icon}: url\\("ggds-icon:[a-z0-9-]+"\\)`), icon);
  const builtBase = new URL('../dist/base.css', src);
  if (!existsSync(builtBase)) return;
  const values = new Map([...strip(readFileSync(builtBase, 'utf8')).matchAll(/(--ggds-icon-[a-z0-9-]+)\s*:\s*url\(\s*(['"])(data:image\/svg\+xml(?:;charset=[\w-]+)?,[\s\S]*?)\2\s*\)/g)]
    .map(([, name, , uri]) => [name, uri]));
  for (const icon of CHROME_ICONS) {
    const uri = values.get(`--ggds-icon-${icon}`);
    assert.ok(uri, `base.css has no --ggds-icon-${icon}`);
    const svg = decodeURIComponent(uri.slice(uri.indexOf(',') + 1));
    assert.match(svg, /^<svg\b/, `${icon}: ${svg.slice(0, 60)}`);
    assert.match(svg, /viewBox=["']0 0 24 24["']/, icon);
    assert.match(svg, /stroke-width=["']1\.5["']/, icon);
  }
});

test('the mask paint rule paints with the text colour and survives forced colours', () => {
  const rule = rules(base).find((r) => r.selector.includes('.ggds-icon-mask')
    && /background-color\s*:\s*var\(--ggds-icon-paint, currentColor\)/.test(r.body) && /forced-color-adjust\s*:\s*none/.test(r.body));
  assert.ok(rule, 'base.css has no .ggds-icon-mask rule with background-color: var(--ggds-icon-paint, currentColor) and forced-color-adjust: none');
});

// Shadows only on floating surfaces, the focus ring, or a 2px inset bar (side navigation, tab links).
const ALLOWED_SHADOWS = ['none', '0 0 0 2px var(--ggds-color-focus-halo)', 'var(--ggds-elevation-1)', 'var(--ggds-elevation-2)', 'var(--ggds-elevation-3)'];
function isInsetBar(value) {
  const parts = value.trim().toLowerCase().split(/\s+/);
  if (parts[0] !== 'inset') return false;
  const lengths = [];
  for (const part of parts.slice(1)) {
    const length = part.match(/^(-?[\d.]+)(px|rem)?$/);
    if (length) lengths.push(Number(length[1]) * (length[2] === 'rem' ? 16 : 1));
    else break; // the colour starts here
  }
  return lengths.length >= 2 && lengths.filter((l) => Math.abs(l) === 2).length === 1 && lengths.every((l) => l === 0 || Math.abs(l) === 2);
}
function shadowProblems(css) {
  const problems = [];
  for (const { selector, body } of rules(css)) {
    for (const [, raw] of body.matchAll(/box-shadow\s*:\s*([^;]+)/g)) {
      const value = raw.replace(/!important/, '').trim().replace(/\s+/g, ' ');
      if (!ALLOWED_SHADOWS.includes(value) && !isInsetBar(value)) problems.push(`${selector} { box-shadow: ${value} }`);
    }
  }
  return problems;
}
test('component CSS has no shadow except none, the focus ring, an elevation token or a 2px inset bar', () => {
  assert.deepEqual(everyComponent((_, css) => shadowProblems(css)), []);
  // The control: an allowed shadow passes, a made-up shadow and a 1px inset do not.
  assert.deepEqual(shadowProblems('.a { box-shadow: none; } .b { box-shadow: 0 0 0 2px var(--ggds-color-focus-halo); } .c { box-shadow: var(--ggds-elevation-2); } .d { box-shadow: inset 2px 0 0 var(--ggds-color-action-primary-bg); }'), []);
  assert.equal(shadowProblems('.bad { box-shadow: 0 2px 4px rgb(0 0 0 / 0.2); }').length, 1);
  assert.equal(shadowProblems('.bad { box-shadow: inset 0 0 0 1px black; }').length, 1);
});

const ACCENT_PROPERTY = /^(?:border-(?:left|right|top|bottom|inline-start|inline-end|block-start|block-end)(?:-width)?|border-width)$/;
function accentBarProblems(css) {
  const problems = [];
  for (const m of strip(css).matchAll(/(?:^|[;{])\s*([a-z-]+)\s*:\s*([^;}]+)/g)) {
    if (!ACCENT_PROPERTY.test(m[1])) continue;
    const lengths = [...m[2].matchAll(/(-?[\d.]+)(px|rem)/g)].map(([, n, unit]) => Number(n) * (unit === 'rem' ? 16 : 1));
    if (lengths.some((l) => l >= 3)) problems.push(`${m[1]}: ${m[2].trim()}`);
  }
  return problems;
}
test('no component has an accent bar of 3px or more', () => {
  assert.deepEqual(everyComponent((_, css) => accentBarProblems(css)), []);
  const bad = '.a { border-left: 4px solid red; } .b { border-inline-start-width: 0.25rem; } .c { border-width: 0 0 0 3px; } .d { border-bottom-width: 3px; } .e { border-block-end: 4px solid; }';
  assert.equal(accentBarProblems(bad).length, 5);
  assert.deepEqual(accentBarProblems('.a { border-left: 1px solid var(--ggds-color-border-subtle); } .b { border-block-start: 2px solid; }'), []);
});

function flagProblems(name, css) {
  // The header's tricolour hairline is the only place on a page for the flag colours.
  return name === 'header.css' ? [] : [...strip(css).matchAll(/--ggds-color-flag-[a-z]+/g)].map((m) => m[0]);
}
test('the flag colours appear only in the header hairline', () => {
  assert.deepEqual(everyComponent(flagProblems), []);
  assert.ok(flagProblems('header.css', '.a { background: linear-gradient(var(--ggds-color-flag-red), var(--ggds-color-flag-gold)); }').length === 0);
  assert.equal(flagProblems('footer.css', '.a { border-top: 1px solid var(--ggds-color-flag-gold); }').length, 1);
});

function weightProblems(css) {
  const problems = [];
  for (const m of strip(css).matchAll(/font-weight\s*:\s*([^;}]+)/g)) {
    if (/(?:^|\s)(?:700|bold)(?:\s|$)/i.test(m[1].trim())) problems.push(`font-weight: ${m[1].trim()}`);
  }
  for (const m of strip(css).matchAll(/--ggds-motion-easing-spring/g)) problems.push(m[0]);
  return problems;
}
test('no component uses a 700 or bold weight literal, or the deprecated spring easing', () => {
  assert.deepEqual(everyComponent((_, css) => weightProblems(css)), []);
  const bad = '.a { font-weight: 700; } .b { font-weight: bold; } .c { transition: all var(--ggds-motion-easing-spring) 1s; }';
  assert.equal(weightProblems(bad).length, 3);
  assert.deepEqual(weightProblems('.a { font-weight: 600; } .b { font-weight: var(--ggds-font-weight-bold); }'), []);
});

function physicalProblems(css) {
  const text = strip(css);
  const problems = [];
  for (const m of text.matchAll(/(?:^|[;{])\s*((?:margin|padding|border)-(?:left|right)(?:-[a-z]+)?)\s*:/g)) problems.push(m[1]);
  for (const m of text.matchAll(/(?:^|[;{])\s*(left|right)\s*:/g)) problems.push(m[1]);
  for (const m of text.matchAll(/\b(?:text-align|float)\s*:\s*(left|right)\b/g)) problems.push(m[0]);
  return problems;
}
test('no component uses a physical property: logical properties only', () => {
  assert.deepEqual(everyComponent((_, css) => physicalProblems(css)), []);
  const bad = '.a { margin-left: 4px; padding-right: 2px; left: 0; right: 0; text-align: right; float: left; border-right: 1px solid; }';
  assert.equal(physicalProblems(bad).length, 7);
  assert.deepEqual(physicalProblems('.a { margin-inline-start: 4px; padding-block-end: 2px; inset-inline-start: 0; text-align: start; border-inline-end: 1px solid; }'), []);
});

function disabledOpacityProblems(css) {
  return rules(css).filter((r) => /(?::disabled|\[disabled|\[aria-disabled)/.test(r.selector) && /(?:^|[;{])\s*opacity\s*:/.test(r.body))
    .map((r) => r.selector);
}
test('a disabled control never fades with opacity', () => {
  assert.deepEqual(everyComponent((_, css) => disabledOpacityProblems(css)), []);
  assert.equal(disabledOpacityProblems('.ggds-button:disabled { opacity: 0.4; } .x[aria-disabled="true"] { opacity: 0.5; }').length, 2);
  assert.deepEqual(disabledOpacityProblems('.ggds-button:disabled { color: var(--ggds-color-action-disabled-text); background: var(--ggds-color-action-disabled-bg); }'), []);
});

const DIRECTIONAL = ['--ggds-icon-arrow-left', '--ggds-icon-arrow-right', '--ggds-icon-chevron-right'];
function rtlProblems(css) {
  const text = strip(css);
  const used = DIRECTIONAL.filter((icon) => text.includes(icon));
  return used.length && !/:dir\(rtl\)/.test(text) ? used : [];
}
test('every component with a directional icon also flips it in right-to-left text', () => {
  assert.deepEqual(everyComponent((_, css) => rtlProblems(css)), []);
  assert.equal(rtlProblems('.x::before { --ggds-mask: var(--ggds-icon-arrow-left); }').length, 1);
  assert.deepEqual(rtlProblems('.x::before { --ggds-mask: var(--ggds-icon-arrow-left); } :dir(rtl) .x::before { transform: scaleX(-1); }'), []);
});

test('the deprecated button modifiers are still styled', () => {
  const selectors = components.flatMap(([, css]) => rules(css).map((r) => r.selector));
  assert.ok(selectors.some((s) => s.includes('.ggds-button--warning')), 'no rule for .ggds-button--warning');
});

test('the new component files exist and are in the build', () => {
  const names = components.map(([file]) => file.replace(/\.css$/, ''));
  for (const component of ['search', 'sheet', 'toast']) {
    assert.ok(names.includes(component), `${component}.css is missing`);
    assert.ok(COMPONENTS.includes(component), `${component} is not in COMPONENTS`);
  }
});

test('the button sets its block size from the 44, 48 and 56 rule', () => {
  const button = components.find(([file]) => file === 'button.css')?.[1] ?? '';
  for (const [size, pattern] of [['compact', '(2\\.75rem|44px)'], ['default', '(3rem|48px)'], ['large', '(3\\.5rem|56px)']]) {
    assert.match(button, new RegExp(pattern), `button.css has no ${size} size (${pattern})`);
  }
  const rule = rules(button).find((r) => r.selector.split(',').map((s) => s.trim()).includes('.ggds-button'));
  assert.ok(rule, 'button.css has no .ggds-button rule');
  assert.match(rule.body, /(?:min-)?(?:height|block-size)\s*:/, rule.body);
});
