// The token layer of the rework, from DESIGN.md section 1: the colour table in light and dark, its contrast
// minimums in both schemes, the type, radius, elevation and motion values, and what the build writes out.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = JSON.parse(readFileSync(new URL('../../packages/tokens/tokens.json', import.meta.url), 'utf8'));
const dist = new URL('../../packages/tokens/dist/', import.meta.url);
const built = { skip: !existsSync(new URL('tokens.css', dist)) && 'run pnpm run build' };

/** Every token in the DTCG tree, by its dotted path. */
// A token's $type may sit on its group (DTCG): each token gets the nearest one.
function flatten(node, path = [], out = new Map(), type = undefined) {
  if (!node || typeof node !== 'object') return out;
  const own = node.$type ?? type;
  if ('$value' in node) {
    out.set(path.join('.'), { ...node, $type: own });
    return out;
  }
  for (const [key, value] of Object.entries(node)) if (!key.startsWith('$') && value && typeof value === 'object') flatten(value, [...path, key], out, own);
  return out;
}
const all = flatten(source);

/** A token value with its {references} followed to the value at the end. */
function resolve(value, seen = new Set()) {
  if (typeof value !== 'string') return value;
  const ref = value.match(/^\{([^}]+)\}$/);
  if (!ref) return value;
  assert.ok(!seen.has(ref[1]), `token reference cycle at ${ref[1]}`);
  const target = all.get(ref[1]);
  assert.ok(target, `there is no token ${ref[1]}`);
  return resolve(target.$value, new Set([...seen, ref[1]]));
}

const cssName = (path) => {
  const parts = path.split('.');
  if (parts.at(-1) === 'default') parts.pop();
  return `--ggds-${parts.join('-')}`;
};

/** Values compared as written: same numbers, same spacing, same case. */
const norm = (value) => String(value).trim().toLowerCase().replace(/\s+/g, ' ').replace(/(^|[\s(,])\.(\d)/g, (_, before, digit) => `${before}0.${digit}`);

// DESIGN.md 1.1, copied as data: token, light value, dark value ("same" where the table says same).
const COLOURS = [
  ['color.text.default', '#14213d', '#e8edf5'],
  ['color.text.muted', '#4a5568', '#a9b4c6'],
  ['color.text.inverse', '#ffffff', '#0e1626'],
  ['color.text.placeholder', '#5c6a80', '#8392ab'],
  ['color.link.default', '{color.brand.700}', '#8fd0f5'],
  ['color.link.hover', '{color.brand.900}', '#c2e6fa'],
  ['color.link.visited', '#5b2a86', '#c9b3ee'],
  ['color.border.subtle', '#d5dbe5', '#26324a'],
  ['color.border.strong', '#9aa5b8', '#56688a'],
  ['color.border.control', '#5c6a80', '#8392ab'],
  ['color.surface.default', '#ffffff', '#0e1626'],
  ['color.surface.sunken', '#f5f7fa', '#0a111e'],
  ['color.surface.raised', '#ffffff', '#16213a'],
  ['color.surface.tint', '#eef1f5', '#1c2840'],
  ['color.surface.highlight', '#f0f8fc', '#14304a'],
  ['color.surface.selected', '#dceff9', '#1f3552'],
  ['color.scrim', 'rgb(20 33 61 / 0.48)', 'rgb(0 0 0 / 0.64)'],
  ['color.action.primary.bg', '#005f8f', '#ffffff'],
  ['color.action.primary.hover', '#00496e', '#dceff9'],
  ['color.action.primary.active', '#00334d', '#c5e5f6'],
  ['color.action.primary.text', '#ffffff', '#00334d'],
  ['color.action.secondary.bg', '#dceff9', '#1f3552'],
  ['color.action.secondary.hover', '#c5e5f6', '#284468'],
  ['color.action.secondary.active', '#b0dbf2', '#31527d'],
  ['color.action.secondary.text', '#00334d', '#e8edf5'],
  ['color.action.quiet.text', '#005f8f', '#8fd0f5'],
  ['color.action.quiet.hover-text', '#00496e', '#c2e6fa'],
  ['color.action.quiet.hover-bg', '#f0f8fc', '#14304a'],
  ['color.action.quiet.active-bg', '#dceff9', '#1f3552'],
  ['color.action.neutral.bg', '#eef1f5', '#1c2840'],
  ['color.action.neutral.hover', '#e2e7ee', '#24324d'],
  ['color.action.neutral.active', '#d5dbe5', '#2c3c5c'],
  ['color.action.neutral.text', '#14213d', '#e8edf5'],
  ['color.action.danger.bg', '#b3261e', '#ff8f85'],
  ['color.action.danger.hover', '#8f1e18', '#ffb0a8'],
  ['color.action.danger.active', '#6f1712', '#ffc9c3'],
  ['color.action.danger.text', '#ffffff', '#2b0a0c'],
  ['color.action.danger-tonal.bg', '#fdecea', '#3a1517'],
  ['color.action.danger-tonal.hover', '#fad6d2', '#4a1b1e'],
  ['color.action.danger-tonal.active', '#f6c1bb', '#5a2226'],
  ['color.action.danger-tonal.text', '#8f1e18', '#ffb0a8'],
  ['color.action.disabled.bg', '#e6eaf0', '#1f2a3e'],
  ['color.action.disabled.text', '#5b6577', '#8a97ad'],
  ['color.status.success.strong', '#0d6b3a', '#6fd8a4'],
  ['color.status.success.subtle', '#e8f5ee', '#0f2e22'],
  ['color.status.warning.strong', '#7a4b00', '#f5c46b'],
  ['color.status.warning.subtle', '#fff6e0', '#33270b'],
  ['color.status.danger.strong', '#b3261e', '#ff8f85'],
  ['color.status.danger.subtle', '#fdecea', '#3a1517'],
  ['color.status.info.strong', '#0b5394', '#8cc4ff'],
  ['color.status.info.subtle', '#e8f1fb', '#0f2440'],
  ['color.status.neutral.strong', '#4a5568', '#a9b4c6'],
  ['color.status.neutral.subtle', '#eef1f5', '#1c2638'],
  ['color.focus.ring', '#ffbf47', 'same'],
  ['color.focus.halo', '#0b0c0c', 'same'],
];

test('every colour in the design has its light value, and its dark value in $extensions.ggds.dark', () => {
  for (const [path, light, dark] of COLOURS) {
    const token = all.get(path);
    assert.ok(token, `${path} is missing from tokens.json`);
    assert.equal(norm(resolve(token.$value)), norm(resolve(light)), `${path}: light value`);
    const got = token.$extensions?.ggds?.dark;
    if (dark === 'same') {
      // "same" in DESIGN.md: the value does not change in dark mode, so an override is optional.
      assert.ok(got === undefined || norm(got) === norm(resolve(light)), `${path}: dark value ${got}`);
    } else {
      assert.ok(got !== undefined, `${path} has no $extensions.ggds.dark`);
      assert.equal(norm(got), norm(dark), `${path}: dark value`);
    }
  }
});

// WCAG 2.2 relative luminance and contrast ratio.
function rgb(colour) {
  const c = norm(colour);
  const short = c.match(/^#([0-9a-f]{3})$/);
  if (short) return [...short[1]].map((x) => parseInt(x + x, 16));
  const long = c.match(/^#([0-9a-f]{6})$/);
  if (long) return [0, 2, 4].map((i) => parseInt(long[1].slice(i, i + 2), 16));
  const fn = c.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/);
  if (fn) return [fn[1], fn[2], fn[3]].map(Number);
  throw new Error(`cannot read the colour ${colour}`);
}
function luminance(colour) {
  const [r, g, b] = rgb(colour).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** A colour token in one scheme. The focus colours are the same in both (DESIGN.md 1.1). */
function colourAt(path, scheme) {
  const token = all.get(path);
  assert.ok(token, `${path} is missing from tokens.json`);
  if (scheme === 'light') return resolve(token.$value);
  const dark = token.$extensions?.ggds?.dark;
  if (dark !== undefined) return dark;
  if (COLOURS.some(([p, , d]) => p === path && d === 'same')) return resolve(token.$value);
  assert.fail(`${path} has no dark value`);
}

const SURFACES = ['color.surface.default', 'color.surface.raised', 'color.surface.sunken'];
const TEXT = ['color.text.default', 'color.text.muted', 'color.link.default', 'color.link.hover', 'color.link.visited'];
const ACTIONS = ['primary', 'secondary', 'neutral', 'danger', 'danger-tonal'];
const STATUSES = ['success', 'warning', 'danger', 'info', 'neutral'];
// Every pair DESIGN.md 1.1 promises: text on a surface, action text on its background, status text on its tint,
// text on the highlighted and selected rows, and borders and focus at 3:1.
const PAIRS = [
  ...TEXT.flatMap((fg) => SURFACES.map((bg) => [fg, bg, 4.5])),
  ...ACTIONS.flatMap((a) => ['bg', 'hover', 'active'].map((state) => [`color.action.${a}.text`, `color.action.${a}.${state}`, 4.5])),
  ['color.action.quiet.text', 'color.surface.default', 4.5],
  ['color.action.quiet.hover-text', 'color.action.quiet.hover-bg', 4.5],
  ['color.action.quiet.hover-text', 'color.action.quiet.active-bg', 4.5],
  ...STATUSES.map((s) => [`color.status.${s}.strong`, `color.status.${s}.subtle`, 4.5]),
  ['color.text.default', 'color.surface.highlight', 4.5],
  ['color.text.default', 'color.surface.selected', 4.5],
  ...SURFACES.map((bg) => ['color.border.control', bg, 3]),
];

test('every approved pair meets its contrast minimum in both schemes', () => {
  const failures = [];
  for (const [fg, bg, min] of PAIRS) {
    for (const scheme of ['light', 'dark']) {
      const ratio = contrast(colourAt(fg, scheme), colourAt(bg, scheme));
      if (ratio < min) failures.push(`${scheme}: ${fg} on ${bg}: ${ratio.toFixed(2)}:1 < ${min}:1`);
    }
  }
  // The focus indicator is the gold ring drawn on a near-black halo. On light surfaces the halo is the visible
  // boundary (the gold is 1.6:1 on white); on dark ones the gold ring is (the halo is near-black itself). So the
  // promise "focus ≥ 3:1 in both schemes" holds for one of the two, and the ring always stands out from its halo.
  for (const bg of SURFACES) {
    for (const scheme of ['light', 'dark']) {
      const ring = colourAt('color.focus.ring', scheme);
      const halo = colourAt('color.focus.halo', scheme);
      const surface = colourAt(bg, scheme);
      const visible = Math.max(contrast(ring, surface), contrast(halo, surface));
      if (visible < 3) failures.push(`${scheme}: focus on ${bg}: ${visible.toFixed(2)}:1 < 3:1`);
      const ringOnHalo = contrast(ring, halo);
      if (ringOnHalo < 3) failures.push(`${scheme}: focus ring on its halo: ${ringOnHalo.toFixed(2)}:1 < 3:1`);
    }
  }
  assert.deepEqual(failures, []);
});

/** The first top-level comma's two arguments of light-dark(...). */
function splitArguments(inner) {
  let depth = 0;
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '(') depth++;
    else if (inner[i] === ')') depth--;
    else if (inner[i] === ',' && depth === 0) return [inner.slice(0, i).trim(), inner.slice(i + 1).trim()];
  }
  return null;
}

test('the built tokens.css writes light-dark() for every token with a dark value, and zeroes durations under reduced motion', built, () => {
  const css = readFileSync(new URL('tokens.css', dist), 'utf8');
  const root = css.split('@media')[0];
  const declared = new Map([...root.matchAll(/(--ggds-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
  for (const [path, token] of all) {
    const name = cssName(path);
    const value = declared.get(name);
    assert.ok(value !== undefined, `tokens.css has no ${name}`);
    const dark = token.$extensions?.ggds?.dark;
    if (dark === undefined) {
      // Shadows are the exception (DESIGN.md 1.3): one string whose colours each carry light-dark().
      if (token.$type === 'shadow') assert.doesNotMatch(value, /^light-dark\(/, `${name}: a shadow keeps its geometry outside light-dark()`);
      else assert.doesNotMatch(value, /light-dark\(/, `${name} has no dark value, so it stays a plain value`);
      continue;
    }
    assert.ok(value.startsWith('light-dark('), `${name}: ${value}`);
    assert.ok(value.endsWith(')'), `${name}: ${value}`);
    const [light, darkPart] = splitArguments(value.slice('light-dark('.length, -1)) ?? [];
    assert.ok(light !== undefined && darkPart !== undefined, `${name}: ${value}`);
    assert.equal(norm(darkPart), norm(dark), `${name}: dark half`);
    const ref = typeof token.$value === 'string' && token.$value.match(/^\{([^}]+)\}$/);
    const lightOk = norm(light) === norm(resolve(token.$value)) || (ref && light === `var(${cssName(ref[1])})`);
    assert.ok(lightOk, `${name}: light half ${light}`);
  }
  // Reduced motion still zeroes every duration.
  const media = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(media, /@media \(prefers-reduced-motion: reduce\)/);
  const durations = [...all.keys()].filter((path) => path.startsWith('motion.duration.'));
  assert.ok(durations.length > 0);
  for (const path of durations) assert.match(media, new RegExp(`${cssName(path)}\\s*:\\s*0ms;`), path);
  for (const [, name, value] of media.matchAll(/(--ggds-[a-z0-9-]+)\s*:\s*([^;]+);/g)) assert.equal(value.trim(), '0ms', name);
});

test('the built tokens.json has a dark map holding exactly the tokens with dark values', built, () => {
  const json = JSON.parse(readFileSync(new URL('tokens.json', dist), 'utf8'));
  const expected = new Map([...all].filter(([, token]) => token.$extensions?.ggds?.dark !== undefined)
    .map(([path, token]) => [cssName(path), token.$extensions.ggds.dark]));
  assert.equal(typeof json.dark, 'object', 'tokens.json has no dark map');
  assert.deepEqual(Object.keys(json.dark).sort(), [...expected.keys()].sort());
  for (const [name, value] of expected) assert.equal(norm(json.dark[name]), norm(value), name);
});

test('the type, radius, elevation and motion tokens have the design values, and the spring no longer overshoots', () => {
  const value = (path) => {
    const token = all.get(path);
    assert.ok(token, `${path} is missing from tokens.json`);
    return token.$value;
  };
  const TYPE = {
    'font.size.xs': '0.8125rem',
    'font.size.sm': '0.9375rem',
    'font.size.base': '1.0625rem',
    'font.size.lg': '1.25rem',
    'font.size.xl': '1.5rem',
    'font.size.2xl': 'clamp(1.5rem, 1.2rem + 1.2vw, 2rem)',
    'font.size.3xl': 'clamp(2rem, 1.4rem + 2.4vw, 3rem)',
    'font.size.display': 'clamp(2.5rem, 1.6rem + 3.6vw, 4rem)',
    'font.weight.regular': 400,
    'font.weight.bold': 600,
    'font.weight.heading': 650,
    'line-height.tight': 1.2,
    'line-height.body': 1.6,
    'line-height.small': 1.5,
    'line-height.display': 1.04,
    'line-height.h1': 1.08,
    'line-height.h2': 1.15,
    'line-height.h3': 1.25,
    'line-height.h4': 1.3,
    'letter-spacing.display': '-0.03em',
    'letter-spacing.h1': '-0.02em',
    'letter-spacing.h2': '-0.015em',
    'space.24': '6rem',
    'radius.control': '8px',
    'radius.popover': '12px',
    'radius.surface': '16px',
  };
  for (const [path, expected] of Object.entries(TYPE)) assert.equal(norm(value(path)), norm(expected), path);

  // Elevations are shadow strings whose colours carry light-dark().
  const e1 = norm(value('elevation.1'));
  assert.match(e1, /^0 1px 0 /, 'elevation.1');
  assert.ok(e1.endsWith('0 2px 8px light-dark(rgb(20 33 61 / 0.06), rgb(0 0 0 / 0.4))'), e1);
  const first = e1.slice('0 1px 0 '.length, e1.indexOf(', 0 2px 8px'));
  assert.ok(['#d5dbe5', 'var(--ggds-color-border-subtle)', 'light-dark(#d5dbe5, #26324a)'].includes(first), `elevation.1 colour: ${first}`);
  assert.equal(norm(value('elevation.2')), '0 0 0 1px light-dark(rgb(20 33 61 / 0.08), rgb(255 255 255 / 0.08)), 0 8px 24px light-dark(rgb(20 33 61 / 0.12), rgb(0 0 0 / 0.5))', 'elevation.2');
  assert.equal(norm(value('elevation.3')), '0 0 0 1px light-dark(rgb(20 33 61 / 0.06), rgb(255 255 255 / 0.08)), 0 24px 64px light-dark(rgb(20 33 61 / 0.24), rgb(0 0 0 / 0.6))', 'elevation.3');

  // DESIGN-FIDELITY.md 9: the approved motion table, with standard and spring as enter aliases.
  assert.deepEqual(value('motion.easing.enter'), [0.2, 0, 0, 1], 'motion.easing.enter');
  assert.deepEqual(value('motion.easing.exit'), [0.3, 0, 1, 1], 'motion.easing.exit');
  assert.deepEqual(value('motion.easing.standard'), [0.2, 0, 0, 1], 'motion.easing.standard');
  assert.deepEqual(value('motion.easing.spring'), [0.2, 0, 0, 1], 'motion.easing.spring');
  for (const path of ['motion.easing.standard', 'motion.easing.spring', 'motion.duration.stagger']) {
    assert.equal(all.get(path)?.$extensions?.ggds?.status, 'deprecated', `${path} is deprecated`);
  }
  const DURATIONS = {
    'motion.duration.fast': '120ms',
    'motion.duration.base': '200ms',
    'motion.duration.slow': '300ms',
    'motion.duration.none': '0ms',
    'motion.duration.stagger': '40ms',
  };
  for (const [path, expected] of Object.entries(DURATIONS)) assert.equal(norm(value(path)), expected, path);
  const DELETED = [
    ...['press', 'release', 'hover', 'change', 'enter-small', 'exit-small', 'enter', 'close', 'exit', 'ceremony']
      .map((name) => `motion.duration.${name}`),
    'motion.easing.brand', 'motion.easing.tray',
  ];
  for (const path of DELETED) assert.ok(!all.has(path), `${path} is gone`);

  for (const [path, token] of all) {
    if (!path.startsWith('motion.easing.')) continue;
    assert.equal(token.$value.length, 4, path);
    for (const y of [token.$value[1], token.$value[3]]) assert.ok(y >= 0 && y <= 1, `${path}: y control point ${y}`);
  }
  for (const point of value('motion.easing.spring')) assert.ok(point >= 0 && point <= 1, `motion.easing.spring: ${point}`);
});

test('the deprecated tokens still exist, so 0.6 sites keep working', () => {
  for (const path of ['radius.sm', 'radius.md', 'radius.lg', 'radius.sheet', 'shadow.1', 'shadow.2', 'shadow.sheet', 'motion.easing.spring']) {
    assert.ok(all.has(path), `${path} is gone`);
  }
});
