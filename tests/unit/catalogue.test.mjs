// The components index (0.6.2): its chips are counted from GGDS's own metadata, and its live previews
// (docs/previews.mjs) are safe to show many times on one page. The browser side is tests/browser/components-index.spec.ts.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { mini } from '../../docs/previews.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const site = join(root, 'site');
const dir = join(root, 'packages', 'html', 'components');
const built = existsSync(join(site, 'components', 'index.html'));
const slugs = readdirSync(dir).filter((d) => existsSync(join(dir, d, 'component.json')));
const meta = (slug) => {
  const m = readFileSync(join(dir, slug, 'guidance.html'), 'utf8').match(/^<!--([\s\S]*?)-->/)[1];
  return Object.fromEntries(m.split(';').map((p) => [p.slice(0, p.indexOf(':')).trim(), p.slice(p.indexOf(':') + 1).trim()]));
};

test('a preview keeps GGDS markup but nothing that can clash, take focus, speak or run', () => {
  const html = mini(`<!-- title: x; layout: main -->
<main class="ggds-main" id="main" tabindex="-1"><h1>Title</h1>
<label class="ggds-label" for="name">Name</label><input class="ggds-input" id="name" name="name" required autofocus aria-describedby="name-hint other">
<p id="name-hint" role="alert" aria-live="polite" style="color:red">Hint</p><a class="ggds-button" href="/next">Go</a><a href="#name">Jump</a>
<details><summary>More</summary></details><button type="submit">Send</button><script>alert(1)</script>
<dialog class="ggds-dialog" id="d"></dialog></main>`, 'pv-x-');
  assert.doesNotMatch(html, /<!--|<script|style=|href=|role="alert"|aria-live|required|autofocus|<main/);
  assert.match(html, /<div class="ggds-main" id="pv-x-main">/);
  assert.match(html, /for="pv-x-name"/);
  assert.match(html, /id="pv-x-name" name="pv-x-name"/);
  assert.match(html, /aria-describedby="pv-x-name-hint pv-x-other"/);
  assert.match(html, /<a class="ggds-button">Go<\/a>/);
  assert.match(html, /<input tabindex="-1" class="ggds-input"/);
  assert.match(html, /<summary tabindex="-1">/);
  assert.match(html, /<button tabindex="-1" type="submit">/);
  assert.match(html, /<dialog open class="ggds-dialog" id="pv-x-d">/);
});

test('the components preview bundle has one preview per component, with ids of its own', { skip: !built && 'site/ not built' }, () => {
  const bundle = JSON.parse(readFileSync(join(site, 'assets', 'previews', 'components.json'), 'utf8'));
  assert.deepEqual(Object.keys(bundle).sort(), [...slugs].sort());
  const page = readFileSync(join(site, 'components', 'index.html'), 'utf8');
  const pageIds = new Set([...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const all = [];
  for (const [slug, html] of Object.entries(bundle)) {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    for (const id of ids) assert.ok(id.startsWith(`pv-${slug}-`), `${slug}: ${id}`);
    all.push(...ids);
    assert.doesNotMatch(html, /<script|\sstyle=|\shref=|\saction=|<main\b|role="alert"|aria-live/, slug);
    assert.ok(html.length > 20, `${slug}: a preview with something in it`);
  }
  assert.equal(new Set(all).size, all.length, 'an id is repeated across previews');
  assert.deepEqual(all.filter((id) => pageIds.has(id)), [], 'a preview id is also an id of the page');
});

test('the chips are counted from guidance.html and component.json, and every card is on the page', { skip: !built && 'site/ not built' }, () => {
  const page = readFileSync(join(site, 'components', 'index.html'), 'utf8');
  const chip = (name) => Number(page.match(new RegExp(`data-filter="${name}">[^<]*<span class="docs-chip__n">(\\d+)</span>`))?.[1]);
  const list = slugs.map((s) => ({ ...meta(s), js: JSON.parse(readFileSync(join(dir, s, 'component.json'), 'utf8')).javascript }));
  // No group chips: the jump links show the groups (the prototype's UX review, S2).
  for (const g of ['page-structure', 'navigation', 'forms', 'content']) assert.doesNotMatch(page, new RegExp(`data-filter="${g}"`));
  for (const s of ['stable', 'beta', 'alpha']) assert.equal(chip(s), list.filter((c) => (c.status ?? 'beta') === s).length, s);
  assert.equal(chip('no-javascript'), list.filter((c) => c.js === null || /^Optional/.test(c.js)).length);
  assert.equal((page.match(/<li class="docs-card docs-card--shot" /g) ?? []).length, slugs.length);
  assert.equal((page.match(/<li class="docs-card[^"]*" [^>]*data-name="[^"]+"/g) ?? []).length, slugs.length);
  assert.match(page, /<label class="docs-filters__namelabel" for="cf-name">Filter by name<\/label>/);
  assert.match(page, new RegExp(`<p class="docs-filters__count" role="status">${slugs.length} components shown</p>`));
  // The old addresses of the groups and the status section still work.
  for (const id of ['page-structure', 'navigation', 'forms', 'content', 'status']) assert.match(page, new RegExp(`id="${id}"`));
  // No query strings: filters live in the hash only.
  assert.doesNotMatch(readFileSync(join(root, 'docs', 'catalogue.js'), 'utf8'), /location\.search\s*=|URLSearchParams/);
});

// The patterns index and pages (stage 6): chips from each pattern's components: list, and a strip of every step.
const pdir = join(root, 'packages', 'html', 'patterns');
const pslugs = readdirSync(pdir).filter((d) => existsSync(join(pdir, d, 'guidance.html')));
const pmeta = (slug) => {
  const m = readFileSync(join(pdir, slug, 'guidance.html'), 'utf8').match(/^<!--([\s\S]*?)-->/)[1];
  return Object.fromEntries(m.split(';').map((p) => [p.slice(0, p.indexOf(':')).trim(), p.slice(p.indexOf(':') + 1).trim()]));
};

test('the patterns index counts its chips from the patterns\' components: lists', { skip: !built && 'site/ not built' }, () => {
  const page = readFileSync(join(site, 'patterns', 'index.html'), 'utf8');
  const uses = pslugs.map((s) => pmeta(s).components.split(',').map((x) => x.trim()));
  const counts = new Map();
  for (const list of uses) for (const c of list) counts.set(c, (counts.get(c) ?? 0) + 1);
  const chips = [...page.matchAll(/data-filter="([^"]+)">[^<]*<span class="docs-chip__n">(\d+)<\/span>/g)].map((m) => [m[1], Number(m[2])]);
  const usesChips = chips.filter(([n]) => n !== 'no-javascript');
  assert.deepEqual(usesChips.map(([, n]) => n), [...counts.values()].filter((n) => n >= 2).sort((a, b) => b - a));
  const needs = (c) => { const j = JSON.parse(readFileSync(join(dir, c, 'component.json'), 'utf8')).javascript; return j != null && !/^Optional/.test(j); };
  assert.deepEqual(chips.find(([n]) => n === 'no-javascript'), ['no-javascript', uses.filter((l) => !l.some(needs)).length]);
  assert.equal((page.match(/<li class="docs-card" /g) ?? []).length, pslugs.length);
});

test('each pattern page has a strip of every step, and a bundle with a preview for each', { skip: !built && 'site/ not built' }, () => {
  for (const slug of pslugs) {
    const page = readFileSync(join(site, 'patterns', slug, 'index.html'), 'utf8');
    const steps = readdirSync(join(pdir, slug, 'examples')).filter((f) => f.endsWith('.html')).map((f) => f.replace(/\.html$/, '')).sort();
    const keys = [...page.matchAll(/data-preview="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(keys, steps, slug);
    for (const s of steps) assert.match(page, new RegExp(`<a class="docs-journey__link" href="#ex-${s}">`), `${slug}: ${s}`);
    const bundle = JSON.parse(readFileSync(join(site, 'assets', 'previews', 'patterns', `${slug}.json`), 'utf8'));
    assert.deepEqual(Object.keys(bundle).sort(), steps, slug);
    const ids = Object.values(bundle).flatMap((h) => [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    assert.equal(new Set(ids).size, ids.length, `${slug}: an id repeats across steps`);
    for (const id of ids) assert.ok(id.startsWith(`pv-${slug}-`), `${slug}: ${id}`);
    for (const h of Object.values(bundle)) assert.doesNotMatch(h, /<script|\sstyle=|\shref=|\saction=|<main\b|role="alert"|aria-live/, slug);
    assert.match(page, /id="components-used"/);
  }
});
