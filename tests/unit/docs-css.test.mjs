// The line between the documentation site and what it shows. Example pages, the showcase and the starter preview
// are what government websites get, so they load GGDS and their own few files, never the documentation's look
// (docs.css). scripts/compare-docs.mjs checks, against a build of main, that they still render exactly the same.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const site = join(root, 'site');
const walk = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)])) : []);
const pages = walk(site).filter((f) => f.endsWith('.html')).map((f) => f.slice(site.length + 1).split('\\').join('/'));
/** The stylesheets a built page links, as paths from site/. */
const sheets = (page) => [...readFileSync(join(site, page), 'utf8').matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => posix.normalize(posix.join(posix.dirname(page), m[1])));

/** The example's source file (packages/html/…/examples/), for a page under site/examples/, or null. */
function exampleSource(page) {
  const [, dir, file] = page.match(/^examples\/(.+)\/([^/]+\.html)$/) ?? [];
  if (!dir || dir.endsWith('/links')) return null;
  const html = join(root, 'packages', 'html');
  const candidates = dir.startsWith('patterns/') ? [join(html, 'patterns', dir.slice(9), 'examples', file)] : [join(html, 'components', dir, 'examples', file)];
  return candidates.find(existsSync) ?? null;
}

test('example pages load only ggds.css, examples.css, themes.css where the example asks, and their own files', () => {
  const examples = pages.filter((p) => p.startsWith('examples/'));
  assert.ok(examples.length > 300, `${examples.length} example pages; run pnpm run build`);
  let checked = 0;
  for (const page of examples) {
    const links = sheets(page);
    const source = exampleSource(page);
    const own = (h) => h.startsWith(`${posix.dirname(page)}/`);
    if (source || /\/links\//.test(page)) {
      const themes = source ? /^<!--[^>]*\bthemes: true\b/.test(readFileSync(source, 'utf8')) : false;
      assert.deepEqual(links, ['assets/ggds.css', 'assets/examples.css', ...(themes ? ['assets/themes/themes.css'] : [])], page);
      checked++;
    } else {
      // The tutorial's demos and the React example: GGDS, a theme, or files of their own.
      for (const h of links) assert.ok(h === 'assets/ggds.css' || /^assets\/themes\/[a-z0-9-]+\.css$/.test(h) || own(h), `${page}: ${h}`);
    }
  }
  assert.ok(checked > 300, `${checked} component and pattern example pages checked`);
});

test('the showcase and the starter preview load GGDS, their own files and the exit bar, never docs.css', () => {
  const isBare = (p) => !/assets\/docs\.js"/.test(readFileSync(join(site, p), 'utf8'));
  const showcase = pages.filter((p) => p.startsWith('showcase/') && isBare(p));
  const starter = pages.filter((p) => p.startsWith('starter/'));
  assert.ok(showcase.length > 10 && starter.length > 10);
  for (const page of showcase) {
    const links = sheets(page);
    assert.deepEqual(links.slice(0, 2), ['assets/ggds.css', 'assets/starter-preview.css'], page);
    for (const h of links.slice(2)) assert.match(h, /^assets\/showcase\/[a-z0-9-]+\.css$/, page);
  }
  for (const page of starter) {
    const links = sheets(page);
    assert.equal(links.at(-1), 'assets/starter-preview.css', page);
    for (const h of links.slice(0, -1)) assert.ok(h.startsWith('starter/'), `${page}: ${h}`);
  }
  for (const page of [...showcase, ...starter]) {
    const html = readFileSync(join(site, page), 'utf8');
    assert.match(html, /<footer class="ggds-footer docs-exit-host">/, `${page}: the footer above the exit bar`);
  }
});

test('no bare page loads the documentation\'s own stylesheets, and no documentation page loads examples.css', () => {
  const docsOnly = /^assets\/(docs|woven|woven-site|home|showcase-tiles)\.css$|^assets\/docs\//;
  for (const page of pages) {
    const html = readFileSync(join(site, page), 'utf8');
    const bare = !/assets\/docs\.js"/.test(html);
    for (const h of sheets(page)) {
      if (bare) assert.doesNotMatch(h, docsOnly, `${page}: ${h}`);
      else assert.notEqual(h, 'assets/examples.css', `${page}: examples.css`);
    }
  }
});

test('examples.css and the exit bar are written exactly from their sources, with nothing imported', () => {
  for (const [built, source] of [['examples.css', 'examples.css'], ['starter-preview.css', 'exit-bar.css']]) {
    const css = readFileSync(join(root, 'docs', source), 'utf8');
    assert.equal(readFileSync(join(site, 'assets', built), 'utf8'), css, built);
    assert.doesNotMatch(css, /@import|@font-face|url\(/, `${source}: no imports, fonts or files`);
    assert.doesNotMatch(css, /:has\(/, `${source}: no :has(), so older browsers get the same page`);
  }
  // The exit bar no longer finds the footer with :has(); the footer is marked instead.
  assert.match(readFileSync(join(root, 'docs', 'exit-bar.css'), 'utf8'), /\.docs-exit-host \{\s*padding-bottom: 0;/);
});
