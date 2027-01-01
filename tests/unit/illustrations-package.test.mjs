// @ggds/illustrations (packages/illustrations): it ships only signed-off drawings, never a withheld one, in GGDS's
// classes, small, and the same in every format. The drawing rules themselves are checked on the sources in
// illustrations.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const pkg = join(root, 'packages', 'illustrations');
const dist = join(pkg, 'dist');
const ill = join(root, 'docs', 'illustrations');
const built = existsSync(join(dist, 'illustrations.json'));
const skip = !built && 'build first (pnpm run build:illustrations)';
const read = (...p) => readFileSync(join(...p), 'utf8');
const list = JSON.parse(read(pkg, 'drawings.json'));
const regions = JSON.parse(read(ill, 'regions', 'regions.json'));
const json = built ? JSON.parse(read(dist, 'illustrations.json')) : {};

test('only signed-off drawings ship: the switch is on, and every one is in SIGNED-OFF.md', () => {
  assert.equal(JSON.parse(read(ill, 'sign-off.json')).drawings, true, 'docs/illustrations/sign-off.json switches the drawings on');
  const ledger = read(ill, 'SIGNED-OFF.md');
  // Each row signs off a range of spots ("`spots/01` to `10`"), and each scene by its file.
  const ranges = [...ledger.matchAll(/`spots\/(\d+)` to `?(\d+)`?/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.ok(ranges.length, 'SIGNED-OFF.md names the range of signed-off spots');
  for (const s of list.spots) {
    const n = Number(s.source.match(/^spots\/(\d+)-/)?.[1]);
    assert.ok(ranges.some(([from, to]) => n >= from && n <= to), `${s.name} (${s.source}) is not in a signed-off range of spots`);
    assert.ok(existsSync(join(ill, s.source)), s.source);
  }
  for (const s of list.scenes ?? []) {
    assert.ok(ledger.includes(`\`${s.source.replace(/\.svg$/, '')}\``), `${s.name} (${s.source}) is not signed off in SIGNED-OFF.md`);
    assert.ok(existsSync(join(ill, s.source)), s.source);
  }
  const regionsSigned = Number(ledger.match(/region drawings of (\d+) regions/)?.[1]);
  const shipped = regions.filter((r) => !r.withheld);
  assert.equal(shipped.length, regionsSigned, `SIGNED-OFF.md signs off ${regionsSigned} region drawings; the package would ship ${shipped.length}`);
});

test('no withheld drawing is in the package, under any name', { skip }, () => {
  const withheld = regions.filter((r) => r.withheld).map((r) => r.slug);
  assert.ok(withheld.length > 0);
  const files = readdirSync(join(dist, 'svg'));
  for (const slug of withheld) {
    assert.ok(!files.some((f) => f.includes(slug)), `dist/svg has a ${slug} drawing`);
    assert.ok(!Object.keys(json).some((n) => n.includes(slug)), `illustrations.json has a ${slug} drawing`);
  }
});

test('every format has the same drawings: svg files, JSON, index.js and all.js', { skip }, async () => {
  const names = [...list.spots.map((s) => s.name), ...(list.scenes ?? []).map((s) => s.name), ...regions.filter((r) => !r.withheld).map((r) => `region-${r.slug}`)].sort();
  assert.deepEqual(Object.keys(json).sort(), names);
  assert.deepEqual(readdirSync(join(dist, 'svg')).map((f) => f.replace(/\.svg$/, '')).sort(), names);
  const all = await import(pathToFileURL(join(dist, 'all.js')).href);
  assert.deepEqual([...all.NAMES].sort(), names);
  for (const n of names) assert.equal(all.ILLUSTRATIONS[n].body, json[n].body, n);
});

test('each drawing: GGDS classes, a gold that works without CSS, small, and alt text in English (French only once it is checked)', { skip }, () => {
  for (const [n, d] of Object.entries(json)) {
    assert.doesNotMatch(d.body, /class="(?!ggds-illustration__)/, `${n}: only ggds-illustration__ classes inside a drawing`);
    assert.doesNotMatch(d.body, /\bstyle=|<script|\bon[a-z]+=|href=/i, `${n}: no style attributes, scripts, handlers or links (a strict CSP)`);
    assert.match(d.body, /<path class="ggds-illustration__accent" fill="#fcd116" stroke="none"/, `${n}: one gold accent, with its fallback fill`);
    assert.ok(gzipSync(d.body, { level: 9 }).length <= ({ spot: 3 * 1024, scene: 8 * 1024 }[d.kind] ?? 700), `${n}: within the brief's budget`);
    assert.ok(d.alt.en.length > 10, `${n}: alt text in English`);
    if (list.frChecked === true) assert.ok(d.alt.fr?.length > 10, `${n}: checked French alt text`);
    else assert.equal(d.alt.fr, undefined, `${n}: the French draft is not shipped until a French speaker has checked it`);
    assert.doesNotMatch(d.alt.en, /^(an? )?illustration of/i, `${n}: alt text says what is shown, not "Illustration of"`);
    const file = read(dist, 'svg', `${n}.svg`);
    assert.match(file, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="\d+" height="\d+" viewBox="0 0 \d+ \d+" color="#14213d"/, `${n}.svg: standalone, sized, in GGDS's text colour`);
  }
});

test('svg(): decorative unless given alt text, escaped, with extra classes', { skip }, async () => {
  const { signpost, regionVolta, svg } = await import(pathToFileURL(join(dist, 'index.js')).href);
  const plain = svg(signpost);
  assert.match(plain, /^<svg class="ggds-illustration" width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="currentColor"[^>]* aria-hidden="true" focusable="false">/);
  const named = svg(regionVolta, { alt: 'Wli "Falls" <here>', class: 'ggds-draw' });
  assert.match(named, /^<svg class="ggds-illustration ggds-illustration--region ggds-draw" width="160" height="120"/);
  assert.match(named, /role="img" aria-label="Wli &quot;Falls&quot; &lt;here>"/);
  assert.doesNotMatch(named, /aria-hidden/);
  const { illustration } = await import(pathToFileURL(join(dist, 'all.js')).href);
  assert.equal(illustration('signpost'), plain);
  assert.throws(() => illustration('upper-west'), /no drawing called "upper-west"/);
});

test('the Illustration examples use the package\'s drawings exactly', { skip }, async () => {
  const { ILLUSTRATIONS } = await import(pathToFileURL(join(dist, 'all.js')).href);
  const bodies = new Set(Object.values(ILLUSTRATIONS).map((d) => d.body));
  const dir = join(root, 'packages', 'html', 'components', 'illustration', 'examples');
  const seen = new Set();
  for (const f of readdirSync(dir)) {
    for (const m of read(dir, f).matchAll(/<svg class="ggds-illustration[^>]*>([\s\S]*?)<\/svg>/g)) {
      assert.ok(bodies.has(m[1]), `${f}: a drawing that is not the package's (rebuild the examples from @ggds/illustrations)`);
      seen.add(m[1]);
    }
  }
  // Every spot is shown; the region drawings are on the map page, which keeps this page within its budget.
  for (const [n, d] of Object.entries(ILLUSTRATIONS)) if (d.kind === 'spot') assert.ok(seen.has(d.body), `the examples show ${n}`);
});

test('the package publishes its files and the drawings\' licence, and names both licences', () => {
  const p = JSON.parse(read(pkg, 'package.json'));
  assert.equal(p.license, '(CC-BY-4.0 AND Apache-2.0)');
  assert.ok(p.files.includes('dist') && p.files.includes('LICENCE-DRAWINGS.md'));
  assert.match(p.scripts.prepack, /LICENCE\.md LICENCE-DRAWINGS\.md/);
  assert.equal(p.sideEffects, false);
  assert.equal(p.version, JSON.parse(read(root, 'packages', 'icons', 'package.json')).version, 'released with the other packages');
});
