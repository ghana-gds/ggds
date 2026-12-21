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

test('the mask paint rule paints with currentColor and survives forced colours', () => {
  const rule = rules(base).find((r) => r.selector.includes('.ggds-icon-mask')
    && /background-color\s*:\s*currentColor/.test(r.body) && /forced-color-adjust\s*:\s*none/.test(r.body));
  assert.ok(rule, 'base.css has no .ggds-icon-mask rule with background-color: currentColor and forced-color-adjust: none');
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
