// The icon layer of the rework: one 1.5 stroke, the Ghana icons, and the size-aware stroke of the built React Icon.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SVG_OPEN } from '../../packages/icons/build.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const pkg = join(root, 'packages', 'icons');
const src = join(pkg, 'src');
const names = readdirSync(src).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)).sort();

test('every icon is drawn with a 1.5 stroke', () => {
  assert.match(SVG_OPEN, /stroke-width="1\.5"/);
  for (const name of names) {
    const svg = readFileSync(join(src, `${name}.svg`), 'utf8');
    assert.ok(svg.startsWith(SVG_OPEN), `${name}.svg does not start with SVG_OPEN`);
  }
});

test('the 13 Ghana icons are in the set', () => {
  const GHANA = ['ghana-card', 'mobile-money', 'digital-address', 'tro-tro', 'cocoa', 'ussd', 'health-insurance', 'district-assembly', 'pension', 'queue-ticket', 'official', 'sms-code', 'canoe'];
  for (const name of GHANA) assert.ok(names.includes(name), `${name}.svg is missing`);
});

// How tests/unit/react.test.mjs loads and renders the built React package.
const reactDist = join(root, 'packages', 'react', 'dist', 'index.js');
const built = { skip: !existsSync(reactDist) && 'run pnpm run build' };
const req = createRequire(join(root, 'packages', 'react', 'package.json'));

test('the built React Icon sets its stroke width from the size', built, async () => {
  const React = req('react');
  const { renderToStaticMarkup } = req('react-dom/server');
  const { Icon } = await import(reactDist);
  for (const [size, width] of [[20, '1.5'], [24, '1.5'], [32, '1.5'], [48, '1'], [64, '0.75']]) {
    const html = renderToStaticMarkup(React.createElement(Icon, { name: 'download', size }));
    assert.match(html, new RegExp(`stroke-width="${width.replace('.', '\\.')}"`), `${size}px: ${html}`);
  }
});
