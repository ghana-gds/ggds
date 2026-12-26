// The showcase (docs/showcase.mjs): each example is its own made-up organisation with its own colour; every link
// on its pages works and stays inside that example (or goes to the showcase index); every page has the same frame
// (example bar, header, one h1, footer); and every page can be reached by clicking from the example's first page.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SHOWCASES, showcaseFiles } from '../../docs/showcase.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = join(root, 'site', 'showcase');
const built = { skip: !existsSync(join(dir, 'index.html')) && 'run pnpm run build' };
const route = (file) => file.replace(/\.html$/, '');
const pagePath = (file) => join(dir, route(file), 'index.html');

test('every example is its own organisation, with its own colour, title and icon', () => {
  for (const key of ['org', 'colour', 'slug', 'title']) {
    const values = SHOWCASES.map((sc) => sc[key]);
    assert.deepEqual(values.filter((v, i) => values.indexOf(v) !== i), [], `two examples share a ${key}`);
  }
  for (const sc of SHOWCASES) {
    assert.ok(sc.summary && sc.uses?.length && sc.behind?.length, `${sc.slug}: summary, uses and behind`);
    assert.equal(typeof sc.common, 'boolean', `${sc.slug}: common or not`);
  }
  assert.ok(SHOWCASES.filter((sc) => sc.common).length >= 8, 'the examples built most often');
});

test('every link on every example page works, and stays inside its example', built, () => {
  const files = new Set(Object.keys(showcaseFiles()));
  for (const sc of SHOWCASES) {
    const own = new Map(sc.pages.map((p) => [route(p.file), p.file]));
    for (const p of sc.pages) {
      const html = readFileSync(pagePath(p.file), 'utf8');
      const main = html.match(/<main[\s\S]*<\/main>/)[0];
      const idsOn = (file) => new Set([...readFileSync(pagePath(file), 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
      const ids = idsOn(p.file);
      const base = `https://ggds.invalid/showcase/${route(p.file)}/`;
      const here = new URL(base).pathname;
      for (const [, attr, url] of main.matchAll(/\s(href|action)="([^"]*)"/g)) {
        if (/^(mailto:|tel:)/.test(url)) continue;
        if (url.startsWith('#')) { assert.ok(ids.has(url.slice(1)), `${sc.slug}/${p.file} → ${url}: no #${url.slice(1)}`); continue; }
        const u = new URL(url, base);
        const where = `${sc.slug}/${p.file} → ${url}`;
        if (u.pathname === here) {
          if (u.hash) assert.ok(ids.has(u.hash.slice(1)), `${where}: no #${u.hash.slice(1)} on the page`);
          continue;
        }
        const m = u.pathname.match(/^\/showcase\/([^/]+?)\/?$/);
        const target = m?.[1] ?? '';
        if (own.has(target)) {
          assert.ok(existsSync(pagePath(own.get(target))), `${where}: missing`);
          if (u.hash) assert.ok(idsOn(own.get(target)).has(u.hash.slice(1)), `${where}: no #${u.hash.slice(1)} there`);
          if (attr === 'action') assert.ok(own.has(target), `${where}: a form must go to a page of its example`);
          continue;
        }
        if (files.has(target)) {
          assert.ok(existsSync(join(dir, target)), `${where}: missing`);
          continue;
        }
        assert.fail(`${where}: leads outside "${sc.name}"`);
      }
      // The header, the tab bar and the footer link only to the example, the index or the documentation.
      for (const [, url] of html.replace(main, '').matchAll(/\shref="([^"#][^"]*)"/g)) {
        if (/^https?:/.test(url)) continue;
        const u = new URL(url, base);
        if (u.pathname === here || /^\/assets\//.test(u.pathname) || u.pathname === '/' || u.pathname === '/showcase/' || u.pathname === '/showcase') continue;
        const m = u.pathname.match(/^\/showcase\/([^/]+?)\/?$/);
        if (m && (own.has(m[1]) || files.has(m[1]))) continue;
        assert.fail(`${sc.slug}/${p.file} → ${url} (outside main) leads outside "${sc.name}"`);
      }
    }
  }
});

test('every page has the same frame: the example bar, the header, one h1, the footer', built, () => {
  for (const sc of SHOWCASES) {
    for (const p of sc.pages) {
      const html = readFileSync(pagePath(p.file), 'utf8');
      const where = `${sc.slug}/${p.file}`;
      assert.equal((html.match(/<h1\b/g) ?? []).length, 1, `${where}: one h1`);
      assert.match(html, /class="docs-exit docs-exit--top"/, `${where}: example bar`);
      assert.match(html, new RegExp(`class="ggds-header__name[^"]*">${sc.org}<`), `${where}: header with ${sc.org}`);
      assert.match(html, /<footer class="ggds-footer[" ]/, `${where}: footer`);
      assert.match(html, new RegExp(`assets/showcase/${sc.slug}\\.css`), `${where}: its own colour`);
    }
  }
});

test('every page of an example can be reached by clicking from its first page', built, () => {
  for (const sc of SHOWCASES) {
    const own = new Map(sc.pages.map((p) => [route(p.file), p.file]));
    const seen = new Set([route(sc.pages[0].file)]);
    const queue = [sc.pages[0].file];
    while (queue.length) {
      const file = queue.shift();
      const html = readFileSync(pagePath(file), 'utf8');
      const base = `https://ggds.invalid/showcase/${route(file)}/`;
      for (const [, url] of html.matchAll(/\s(?:href|action)="([^"#]+)/g)) {
        const m = new URL(url, base).pathname.match(/^\/showcase\/([^/]+?)\/?$/);
        const target = m?.[1];
        if (target && own.has(target) && !seen.has(target)) { seen.add(target); queue.push(own.get(target)); }
      }
    }
    assert.deepEqual([...own.keys()].filter((f) => !seen.has(f)), [], `${sc.slug}: pages no link reaches`);
  }
});
