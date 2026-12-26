// Guide pages and the Foundations split (0.6.2, stage 9): every page that is mostly text shares one layout
// (docs/guide.mjs), Colour and Typography are pages of their own while Foundations keeps its ids, and each component
// page shows where it is used as a strip of small screens. The browser side is tests/browser/guides.spec.ts.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { GUIDE_SECTIONS } from '../../docs/guide.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const site = join(root, 'site');
const out = (p) => (p === 'index.html' || p.endsWith('/index.html') ? p : `${p.replace(/\.html$/, '')}/index.html`);
const built = existsSync(join(site, out('colour.html')));
const read = (p) => readFileSync(join(site, out(p)), 'utf8');
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

// The pages the guide layout covers, with their section's side menu, and the front pages without one.
const WITH_MENU = ['accessibility', 'buying', 'changelog', 'conformance', 'digital-presence', 'framework', 'maturity-model', 'performance', 'register',
  'research-plan', 'service-standard', 'versions', 'wordpress', 'foundations', 'colour', 'typography', 'themes', 'icons',
  'get-started/content', 'get-started/designers', 'get-started/developers', 'get-started/service-owners', 'get-started/tutorial'].map((p) => `${p}.html`);
const FRONT = ['get-started', 'make-a-website', 'standards', 'contribute', 'region-sources'].map((p) => `${p}.html`);

test('every guide page has its section\'s side menu, marking the page, and previous and next', { skip: !built && 'run pnpm run build' }, () => {
  for (const page of WITH_MENU) {
    const html = read(page);
    const section = GUIDE_SECTIONS.find((s) => s.pages.some(([p]) => p === page));
    assert.ok(section, `${page}: in a section`);
    const nav = html.match(/<nav class="docs-sidenav docs-sidenav--guide[^"]*" aria-label="Pages in ([^"]+)">([\s\S]*?)<\/nav>/);
    assert.ok(nav, `${page}: a side menu`);
    assert.equal(nav[1], section.name.replace('&', '&amp;'));
    assert.equal((nav[2].match(/aria-current="page"/g) ?? []).length, 1, `${page}: marks one page`);
    assert.match(nav[2], /href="\.\/" aria-current="page"/);
    assert.match(html, /class="docs-pager"/, `${page}: previous and next`);
    assert.match(html, /<div class="docs-content docs-guide">/);
  }
  // Get started's menu is the one that stays on phones, as a row of links.
  assert.match(read('get-started/content.html'), /docs-sidenav--tabs/);
  assert.doesNotMatch(read('accessibility.html'), /docs-sidenav--tabs/);
});

test('the front pages of a section have the layout without a side menu', { skip: !built && 'run pnpm run build' }, () => {
  for (const page of FRONT) {
    const html = read(page);
    assert.match(html, /class="docs-guide docs-guide--front"/, page);
    assert.doesNotMatch(html, /docs-sidenav--guide/, page);
  }
});

test('What\'s new lists every version at the top, each with an address of its own, on one of its two pages', { skip: !built && 'run pnpm run build' }, () => {
  // The newest two minor versions are on changelog.html; older ones on changelog-earlier.html (its weight budget).
  const heads = [...readFileSync(join(root, 'CHANGELOG.md'), 'utf8').matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  const expected = heads.map((h) => (/^Version (\S+)/.test(h) ? `v${h.match(/^Version (\S+)/)[1].replaceAll('.', '-')}` : h.toLowerCase()));
  const pages = { changelog: read('changelog.html') };
  if (existsSync(join(site, out('changelog-earlier.html')))) pages['changelog-earlier'] = read('changelog-earlier.html');
  for (const [name, html] of Object.entries(pages)) {
    const list = html.match(/<ul class="docs-versions__list">([\s\S]*?)<\/ul>/)[1];
    const links = [...list.matchAll(/href="([^"#]*)#([^"]+)"/g)];
    assert.deepEqual(links.map((m) => m[2]), expected, `${name}: every version, in order`);
    for (const [, href, id] of links) {
      const target = href === '' ? name : href.includes('changelog-earlier') ? 'changelog-earlier' : 'changelog';
      assert.ok(ids(pages[target]).has(id), `${name}: ${target}#${id}`);
    }
    assert.match(html, /assets\/docs-changelog\.css/);
  }
  assert.ok(ids(pages.changelog).has(expected.find((x) => x.startsWith('v'))), 'the newest version is on changelog.html');
});

test('Colour and Typography are pages of their own, and Foundations keeps every id people link to', { skip: !built && 'run pnpm run build' }, () => {
  const found = ids(read('foundations.html'));
  for (const id of ['colour', 'contrast', 'text', 'spacing', 'layout', 'sizes-and-touch-targets', 'focus', 'corners-and-shadows', 'motion', 'layers', 'icons']) assert.ok(found.has(id), `foundations.html#${id}`);
  assert.match(read('foundations.html'), /href="\.\.\/colour\/"/);
  assert.match(read('foundations.html'), /href="\.\.\/typography\/"/);
  const colour = read('colour.html');
  // Every colour pair in tokens.json is on the Colour page, measured.
  const pairs = JSON.parse(readFileSync(join(root, 'packages', 'tokens', 'tokens.json'), 'utf8')).$extensions.ggds.contrastPairs;
  assert.equal((colour.match(/class="docs-pairs__item"/g) ?? []).length, pairs.length);
  assert.ok(ids(colour).has('contrast'));
  const type = read('typography.html');
  for (const ch of ['ɛ', 'Ɛ', 'ɔ', 'Ɔ', 'ŋ', 'Ŋ', '₵']) assert.ok(type.includes(ch), ch);
  assert.match(type, /U\+025B/);
  // The font list is GGDS's own token, not a copy.
  assert.match(type, /system-ui, -apple-system, &quot;Segoe UI&quot;, Roboto/);
  for (const p of ['colour.html', 'typography.html']) assert.match(read(p), /assets\/docs-foundations\.css/, p);
});

test('each component that a pattern uses shows where, as a strip with its own bundle, the component outlined', { skip: !built && 'run pnpm run build' }, () => {
  const patternsDir = join(root, 'packages', 'html', 'patterns');
  const uses = {};
  for (const p of readdirSync(patternsDir).filter((d) => existsSync(join(patternsDir, d, 'guidance.html')))) {
    const m = readFileSync(join(patternsDir, p, 'guidance.html'), 'utf8').match(/components:\s*([^;>]+)/);
    for (const c of m[1].split(',').map((x) => x.trim())) (uses[c] ??= []).push(p);
  }
  const compDir = join(root, 'packages', 'html', 'components');
  for (const slug of readdirSync(compDir).filter((d) => existsSync(join(compDir, d, 'component.json')))) {
    const html = read(`components/${slug}.html`);
    const bundleFile = join(site, 'assets', 'previews', 'components', `${slug}.json`);
    if (!uses[slug]) {
      assert.doesNotMatch(html, /id="used-in"/, slug);
      assert.ok(!existsSync(bundleFile), `${slug}: no bundle`);
      continue;
    }
    assert.equal((html.match(/<li class="docs-journey__item">/g) ?? []).length, uses[slug].length, slug);
    assert.match(html, new RegExp(`data-previews="\\.\\./\\.\\./assets/previews/components/${slug}\\.json"`));
    assert.match(html, /assets\/previews\.js/);
    const bundle = JSON.parse(readFileSync(bundleFile, 'utf8'));
    assert.deepEqual(Object.keys(bundle).sort(), [...uses[slug]].sort(), slug);
    // Outlined where a step shows it (the strip names that step); otherwise the pattern's first screen, as it is.
    const outlined = Object.values(bundle).filter((m) => m.includes('docs-outline')).length;
    assert.equal(outlined, (html.match(/class="docs-journey__note">Step: /g) ?? []).length, `${slug}: outlined steps`);
    for (const [key, markup] of Object.entries(bundle)) {
      assert.ok((markup.match(/docs-outline/g) ?? []).length <= 1, `${slug} in ${key}: one outline`);
      for (const [, id] of markup.matchAll(/\sid="([^"]+)"/g)) assert.ok(id.startsWith(`pv-${slug}-${key}-`), `${slug} in ${key}: ${id}`);
    }
  }
});
