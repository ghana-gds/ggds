// The spot drawings (docs/spots.mjs) and the page-not-found page. The switch is docs/illustrations/sign-off.json (on
// since the owner approved the drawings on 26 December 2026). With it off, the built site has no drawing, none of
// their CSS or script, and no illustrator credit. ILLUSTRATIONS=1 pnpm run build:docs, then
// ILLUSTRATIONS=1 node --test tests/unit/spots.test.mjs, checks a build with them on.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CREDIT, PLACES, illustrationsOn, placeSpots } from '../../docs/spots.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const site = join(root, 'site');
const ill = join(root, 'docs', 'illustrations');
const walk = (d) => (existsSync(d) ? readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)])) : []);
// A page's name in the site, such as components/field.html: with / on every computer, also on Windows.
const rel = (f) => f.slice(site.length + 1).split(sep).join('/');
const on = illustrationsOn(root);
const built = existsSync(join(site, 'index.html'));
// Every spot drawing's longest path, which no other file would have by chance.
const spotPaths = readdirSync(join(ill, 'spots')).filter((f) => f.endsWith('.svg')).map((f) => {
  const ds = [...readFileSync(join(ill, 'spots', f), 'utf8').matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).sort((a, b) => b.length - a.length);
  return [f, ds[0]];
});
const CREDIT_TEXT = 'Illustrations by GGDS, CC BY 4.0';

test('the switch says who signed the drawings off, and cannot be turned on without it', () => {
  const s = JSON.parse(readFileSync(join(ill, 'sign-off.json'), 'utf8'));
  // On since 26 December 2026, when the owner approved the first versions (docs/illustrations/SIGNED-OFF.md).
  if (s.drawings) assert.match(String(s.signedOffBy), /\S.*\d{4}/, 'signedOffBy names who signed off, and when');
  else assert.equal(s.signedOffBy, null);
  const tmp = mkdtempSync(join(tmpdir(), 'ggds-spots-'));
  try {
    mkdirSync(join(tmp, 'docs', 'illustrations'), { recursive: true });
    writeFileSync(join(tmp, 'docs', 'illustrations', 'sign-off.json'), JSON.stringify({ drawings: true, signedOffBy: null }));
    assert.throws(() => illustrationsOn(tmp, {}), /signedOffBy/);
    writeFileSync(join(tmp, 'docs', 'illustrations', 'sign-off.json'), JSON.stringify({ drawings: false, signedOffBy: null }));
    assert.equal(illustrationsOn(tmp, {}), false);
    assert.equal(illustrationsOn(tmp, { ILLUSTRATIONS: '1' }), true);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('the credit says exactly "Illustrations by GGDS, CC BY 4.0"', () => {
  assert.equal(CREDIT.replace(/<[^>]+>/g, ''), CREDIT_TEXT);
});

test('switch off: no built file has a drawing, the drawings\' CSS or script, or the credit', { skip: (!built && 'build the site first') || (on && 'the drawings are on in this build') }, () => {
  assert.ok(!existsSync(join(site, 'assets', 'spots.css')), 'site/assets/spots.css');
  assert.ok(!existsSync(join(site, 'assets', 'spots.js')), 'site/assets/spots.js');
  for (const f of walk(site).filter((x) => /\.(html|json|js|css|svg|txt|xml)$/.test(x))) {
    const text = readFileSync(f, 'utf8');
    const name = rel(f);
    for (const [svg, d] of spotPaths) assert.ok(!text.includes(d), `${name} has the drawing ${svg}`);
    assert.ok(!text.includes('Illustrations by'), `${name} credits the illustrations`);
    assert.doesNotMatch(text, /assets\/spots\.(css|js)|class="docs-spot|class="illus/, `${name} loads or shows a drawing`);
  }
});

test('no withheld region drawing is in the repository or the built site', () => {
  const regions = JSON.parse(readFileSync(join(root, 'docs', 'map', 'regions.json'), 'utf8'));
  const withheld = regions.filter((r) => r.withheld).map((r) => r.slug);
  assert.deepEqual(withheld, ['savannah', 'upper-west'], 'withheld today: Savannah and Upper West, until their custodians agree');
  for (const slug of withheld) {
    for (const d of [join(ill, 'regions'), join(root, 'docs', 'map', 'drawings')]) assert.ok(!existsSync(join(d, `${slug}.svg`)), `${d}/${slug}.svg`);
    assert.ok(!walk(site).some((f) => f.endsWith(`/${slug}.svg`)), `site has ${slug}.svg`);
  }
  // The region drawings are kept in two places (the illustrator's folder and the map's): they must not drift apart.
  for (const f of readdirSync(join(root, 'docs', 'map', 'drawings'))) {
    assert.equal(readFileSync(join(root, 'docs', 'map', 'drawings', f), 'utf8'), readFileSync(join(ill, 'regions', f), 'utf8'), `docs/map/drawings/${f} differs from docs/illustrations/regions/${f}`);
  }
});

test('the page-not-found page: a message, a search form that goes to the search page, and the main sections', { skip: !built && 'build the site first' }, () => {
  const html = readFileSync(join(site, '404.html'), 'utf8');
  assert.match(html, /<h1[^>]*>(<span class="docs-spothead__text">)?Page not found/);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /<form class="docs-notfound__search" role="search" aria-label="Search the documentation" action="\/ggds\/search\.html" method="get">/);
  assert.match(html, /<label class="docs-notfound__label" for="docs-nf-q">/);
  assert.match(html, /<input [^>]*id="docs-nf-q" name="q" type="search"/);
  for (const href of ['get-started.html', 'make-a-website.html', 'components/index.html', 'patterns/index.html', 'foundations.html', 'standards.html', 'contribute.html', 'index.html']) {
    assert.ok(html.includes(`<li><a href="/ggds/${href}">`), href);
    assert.ok(existsSync(join(site, href)), href);
  }
  // GitHub Pages serves it at any missing address, at any depth: every link starts at the site's root, /ggds/, and
  // points at a file that exists. No other page uses such links.
  const urls = [...html.matchAll(/\s(?:href|src|action)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:|#|mailto:)/.test(u));
  assert.ok(urls.length > 15);
  for (const u of urls) {
    assert.match(u, /^\/ggds\//, `404.html: ${u} is not root-relative`);
    assert.ok(existsSync(join(site, u.slice('/ggds/'.length).split(/[?#]/)[0])), `404.html: ${u} does not exist`);
  }
  for (const f of walk(site).filter((x) => x.endsWith('.html') && !`/${rel(x)}`.endsWith('/404.html'))) {
    assert.doesNotMatch(readFileSync(f, 'utf8').replace(/<code>[\s\S]*?<\/code>/g, ''), /\s(?:href|src|action)="\/ggds\//, `${rel(f)} uses /ggds/ links`);
  }
  // Search (stage 7) lists each page's address in search-titles.json; the page-not-found page must not be one.
  for (const f of ['search-titles.json', 'search-index.json']) {
    assert.doesNotMatch(readFileSync(join(site, 'assets', f), 'utf8'), /"404\.html/, `the page-not-found page is in ${f}`);
  }
});

test('placeSpots puts each of the seven drawings in its place, decorative, with its CSS, script and the credit', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'ggds-spots-'));
  try {
    const page = (main) => `<!doctype html>\n<html><head>\n<title>t</title>\n</head><body><main id="main">\n<div class="ggds-main">${main}</div>\n<div class="docs-feedback">\n<p>x</p>\n</div>\n</main></body></html>\n`;
    const pages = {
      '404.html': '<h1>Page not found</h1>',
      'contribute.html': '<h1>Contribute</h1>',
      'patterns/addresses.html': '<h1>Ask for an address</h1>',
      'components/field.html': '<h2 class="docs-example__title" id="ex-1-text-input">Example: Text input with hint</h2>',
      'make-a-website.html': '<h2 id="starter-h">Your website</h2>',
      'index.html': '<section class="docs-band docs-band--deadline"><div class="docs-split__body">\n<p class="docs-measure">Text</p></div></section>',
      'search.html': '<div hidden><span data-docs-spot="07-search"></span><p>Nothing found.</p></div>',
    };
    mkdirSync(join(tmp, 'assets'));
    const fresh = () => {
      for (const [f, main] of Object.entries(pages)) {
        mkdirSync(join(tmp, f, '..'), { recursive: true });
        writeFileSync(join(tmp, f), page(main));
      }
    };
    fresh();
    const placed = placeSpots({ root, site: tmp, on: true });
    assert.equal(placed.length, 7);
    assert.deepEqual(PLACES.map((p) => p.drawing).sort(), ['03-form', '05-address', '06-deadline', '07-search', '08-signpost', '09-feedback', '10-office']);
    for (const p of PLACES) {
      const html = readFileSync(join(tmp, p.page), 'utf8');
      const depth = '../'.repeat(p.page.split('/').length - 1);
      assert.equal((html.match(/<span class="docs-spot[ "]/g) ?? []).length, 1, `${p.page}: one drawing`);
      assert.match(html, /<svg aria-hidden="true" focusable="false"[^>]* class="illus"/, `${p.page}: decorative`);
      assert.ok(html.includes(spotPaths.find(([f]) => f.startsWith(p.drawing))[1]), `${p.page}: ${p.drawing}`);
      assert.ok(html.includes(`<link rel="stylesheet" href="${depth}assets/spots.css">`), `${p.page}: spots.css`);
      assert.ok(html.includes(`<script type="module" src="${depth}assets/spots.js"></script>`), `${p.page}: spots.js`);
      assert.equal(html.replace(/<[^>]+>/g, '').split(CREDIT_TEXT).length - 1, 1, `${p.page}: the credit`);
    }
    assert.match(readFileSync(join(tmp, '404.html'), 'utf8'), /data-illus-static/, 'the signpost sits above a form, so it stays still');
    // Their own small files, loaded only where a drawing is, outside the docs scripts' 8,000-byte ceiling.
    const gz = (f) => gzipSync(readFileSync(join(tmp, 'assets', f)), { level: 9 }).length;
    assert.ok(gz('spots.js') <= 1000, `spots.js: ${gz('spots.js')} bytes gzip`);
    assert.ok(gz('spots.css') <= 1500, `spots.css: ${gz('spots.css')} bytes gzip`);
    // A place that is missing stops the build, so no drawing silently goes astray.
    fresh();
    writeFileSync(join(tmp, 'contribute.html'), page('<h1>Something else</h1>'));
    assert.throws(() => placeSpots({ root, site: tmp, on: true }), /contribute\.html/);
    // Off, nothing is touched.
    fresh();
    assert.deepEqual(placeSpots({ root, site: tmp, on: false }), []);
    assert.doesNotMatch(readFileSync(join(tmp, 'contribute.html'), 'utf8'), /docs-spot/);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('switch on: six pages have their drawing (search waits for its hook), each with the credit, and no other page has one; the homepage has more', { skip: (!built && 'build the site first') || (!on && 'the drawings are off in this build (ILLUSTRATIONS=1 to check them on)') }, () => {
  for (const p of PLACES) {
    const html = readFileSync(join(site, p.page), 'utf8');
    if (p.hook && !html.includes('data-docs-spot') && !html.includes('docs-spot')) continue;
    // The homepage (0.7.0) also has the drawings of the phone in its hero and of what is new: its own, not a place's.
    const n = (html.match(/<span class="docs-spot[ "]/g) ?? []).length;
    if (p.page === 'index.html') assert.ok(n >= 1, p.page); else assert.equal(n, 1, p.page);
    assert.match(html, /<svg aria-hidden="true" focusable="false"/, p.page);
    assert.ok(html.replace(/<[^>]+>/g, '').includes(CREDIT_TEXT), `${p.page}: the credit`);
  }
  const withSpot = walk(site).filter((f) => f.endsWith('.html') && readFileSync(f, 'utf8').includes('class="docs-spot')).map(rel).sort();
  assert.deepEqual(withSpot, PLACES.map((p) => p.page).filter((p) => p !== 'search.html' || withSpot.includes(p)).sort());
  // The homepage hero's drawings are only inside the phone, which is a decorative picture (aria-hidden).
  const home = readFileSync(join(site, 'index.html'), 'utf8');
  const hero = home.match(/<section class="docs-hero[ "][\s\S]*?<\/section>/)?.[0] ?? '';
  assert.equal((hero.match(/docs-spot/g) ?? []).length, (hero.match(/<div class="docs-hero__phone" aria-hidden="true">[\s\S]*$/)?.[0].match(/docs-spot/g) ?? []).length, 'drawings in the hero only inside the phone');
});
