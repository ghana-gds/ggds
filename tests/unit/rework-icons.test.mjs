// The icon layer of the rework, from DESIGN.md sections 3 and 4: one 1.5 stroke, the Ghana icons, the marks that
// ship but stay out of the icon set, and the size-aware stroke of the built React Icon.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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

const MARKS = {
  'ghana-arms.svg': '74b5a44a8299041a7c1200a2a08426ab1cafac67e1055b9658818a605cc70b70',
  'ghana-arms-mark.svg': '74b5a44a8299041a7c1200a2a08426ab1cafac67e1055b9658818a605cc70b70',
  'ghana-seal.svg': '20fa9ab645f7775dd75bf35c12816a1399ee7951accda88837a1e6e9c87fc66e',
};

test('the marks are the approved files, and the README says where they may be used', () => {
  const dir = join(pkg, 'marks');
  assert.ok(existsSync(dir), 'packages/icons/marks is missing');
  const entries = readdirSync(dir);
  assert.deepEqual(entries.filter((f) => f.endsWith('.svg')).sort(), Object.keys(MARKS).sort());
  assert.deepEqual(entries.filter((f) => !f.endsWith('.svg') && f !== 'README.md' && !f.startsWith('.')), []);
  for (const [file, sha] of Object.entries(MARKS)) {
    assert.equal(createHash('sha256').update(readFileSync(join(dir, file))).digest('hex'), sha, file);
  }
  assert.ok(entries.includes('README.md'), 'marks/README.md is missing');
  const readme = readFileSync(join(dir, 'README.md'), 'utf8');
  assert.match(readme, /NITA/, 'the README must mention NITA');
});

test('the marks ship in the package and stay out of the icon set', () => {
  const manifest = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
  assert.ok(manifest.files.includes('marks'), 'package.json "files" does not include marks');
  const dist = join(pkg, 'dist', 'icons.json');
  if (!existsSync(dist)) return; // built by pnpm run build
  const icons = Object.keys(JSON.parse(readFileSync(dist, 'utf8')));
  for (const mark of Object.keys(MARKS).map((f) => f.slice(0, -4))) assert.ok(!icons.includes(mark), `the icon set has ${mark}`);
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
