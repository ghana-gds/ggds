// The regions page's regions (docs/regions.mjs, regions.html). Facts beyond each region's name and capital, and the region drawings,
// are published only after review by people from the regions (docs/map/region-review.json, REGION_DETAILS=1 for one
// build). A drawing marked "withheld" in docs/map/regions.json is never published, whatever the setting.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadRegions, mapBlock, mapCss, regionList, regionSourcesBody } from '../../docs/regions.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = join(root, 'docs', 'map');
const site = join(root, 'site');
const walk = (d) => (existsSync(d) ? readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)])) : []);
const regions = JSON.parse(readFileSync(join(dir, 'regions.json'), 'utf8'));
const withheld = regions.filter((r) => r.withheld);
const setting = JSON.parse(readFileSync(join(dir, 'region-review.json'), 'utf8')).details === true || process.env.REGION_DETAILS === '1';
// Words only the facts use: a festival, a place, and the headings of the facts.
const FACT_WORDS = ['Hogbetsotso', 'Wli Falls', 'Languages include', 'Festivals</dt>'];

test('a withheld drawing is not in the repository at all', () => {
  assert.deepEqual(withheld.map((r) => r.name), ['Savannah', 'Upper West'], 'withheld today: Savannah and Upper West, until their custodians agree');
  for (const r of withheld) assert.ok(!existsSync(join(dir, 'drawings', `${r.slug}.svg`)), `docs/map/drawings/${r.slug}.svg`);
});

test('the built site never has a withheld drawing, and has no region drawing or fact while the details are off', { skip: !existsSync(site) && 'build the site first' }, () => {
  const files = walk(site);
  for (const r of withheld) assert.ok(!files.some((f) => f.endsWith(`/regions/${r.slug}.svg`)), `site/regions/${r.slug}.svg must not exist`);
  if (setting) return;
  assert.ok(!existsSync(join(site, 'regions')), 'site/regions/ (the drawings) is only written with the details on');
  const drawings = readdirSync(join(dir, 'drawings')).map((f) => readFileSync(join(dir, 'drawings', f), 'utf8').match(/d="([^"]{40,})"/)[1]);
  for (const f of files.filter((x) => /\.(html|json|js|svg|css)$/.test(x))) {
    const text = readFileSync(f, 'utf8');
    for (const w of FACT_WORDS) assert.ok(!text.includes(w), `${f.slice(site.length + 1)} has "${w}"`);
    for (const d of drawings) assert.ok(!text.includes(d), `${f.slice(site.length + 1)} has a region drawing`);
  }
  const page = readFileSync(join(site, 'regions.html'), 'utf8');
  assert.equal((page.match(/class="docs-regionlist__item"/g) ?? []).length, 16, 'all 16 regions are listed');
  assert.doesNotMatch(page, /docs-regionpanel|<details class="docs-regionlist/, 'no facts card and no rows that open');
});

test('only keyboard focus turns a map label white; hover keeps the ink label', () => {
  const R = loadRegions(dir, { details: false });
  const css = mapCss(R);
  assert.match(css, /:focus-visible/);
  assert.doesNotMatch(css, /:hover/);
});

test('details off: name and capital only; the map still links every region to its row', () => {
  const R = loadRegions(dir, { details: false });
  const map = mapBlock(R, { skipTo: 'next' });
  const list = regionList(R);
  assert.equal((map.match(/class="docs-map__region" href="#region-[a-z-]+"/g) ?? []).length, 16);
  for (const r of regions) assert.match(list, new RegExp(`id="region-${r.slug}"[\\s\\S]*?${r.name}[\\s\\S]*?${r.capital}`), r.name);
  assert.doesNotMatch(map + list, /docs-regionpanel|<details|<img|Festivals|Languages include/);
  const sources = regionSourcesBody(R);
  assert.doesNotMatch(sources, /<dt>(Created|Languages|Festivals|Craft|Place|Tradition)<\/dt>/, 'the sources page lists only the capitals’ sources');
  assert.equal((sources.match(/<dt>Capital<\/dt>/g) ?? []).length, 16);
});

test('details on: the facts card, a row that opens for every region, and every drawing except the withheld ones', () => {
  const R = loadRegions(dir, { details: true });
  const map = mapBlock(R, { skipTo: 'next' });
  const list = regionList(R);
  assert.match(map, /id="docs-regionpanel"/);
  assert.equal((list.match(/<details class="docs-regionlist__more"/g) ?? []).length, 16);
  for (const w of ['Hogbetsotso', 'Wli Falls', 'Languages include']) assert.ok(list.includes(w), w);
  const drawn = [...list.matchAll(/<img src="regions\/([a-z-]+)\.svg"/g)].map((m) => m[1]);
  assert.equal(drawn.length, 14);
  for (const r of withheld) {
    assert.ok(!drawn.includes(r.slug), `${r.name}'s drawing is withheld`);
    assert.match(list, new RegExp(`id="region-${r.slug}"[\\s\\S]*?<dt>Capital</dt>`), `${r.name} still shows its facts`);
  }
  assert.match(regionSourcesBody(R), /<dt>Festivals<\/dt>/);
});

test('the map and the list are on the regions page, not the homepage', { skip: !existsSync(site) && 'build the site first' }, () => {
  const home = readFileSync(join(site, 'index.html'), 'utf8');
  assert.doesNotMatch(home, /class="docs-map|class="docs-regionlist|assets\/regions\.js/, 'no map, list or map script on the homepage');
  assert.match(home, /<a href="regions\.html">/, 'the homepage links to the regions page');
  const page = readFileSync(join(site, 'regions.html'), 'utf8');
  assert.equal((page.match(/class="docs-map__region"/g) ?? []).length, 16, 'the map links all 16 regions');
  assert.match(page, /assets\/regions\.js/);
  assert.match(page, /href="#regions-list"/, 'the map can be skipped to the list');
});

test('both builds have a visible-map return target and keep the desktop region links', () => {
  for (const details of [true, false]) {
    const R = loadRegions(dir, { details });
    const map = mapBlock(R, { skipTo: 'next' });
    const list = regionList(R);
    assert.match(map, /id="docs-regions-map" tabindex="-1"/);
    assert.equal((list.match(/class="docs-regionlist__back-narrow" href="#docs-regions-map"/g) ?? []).length, 16);
    for (const r of R.regions) assert.ok(list.includes(`class="docs-regionlist__back-wide" href="#map-${r.id}"`), r.name);
  }
});

test('"Back to the map" is outside the disclosure, so a row reached from the map while still closed has it', () => {
  const list = regionList(loadRegions(dir, { details: true }));
  assert.equal((list.match(/<\/details><p class="docs-regionlist__back">/g) ?? []).length, 16);
  for (const d of list.match(/<details[\s\S]*?<\/details>/g)) assert.doesNotMatch(d, /docs-regionlist__back/);
});
