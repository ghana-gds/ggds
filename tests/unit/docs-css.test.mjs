// The line between the documentation site and what it shows. Example pages, the showcase and the starter preview
// are what government websites get, so they load GGDS and their own few files, never the documentation's look
// (docs.css). scripts/compare-docs.mjs checks, against a build of main, that they still render exactly the same.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../../', import.meta.url));
const site = join(root, 'site');
const walk = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)])) : []);
const pages = walk(site).filter((f) => f.endsWith('.html')).map((f) => f.slice(site.length + 1).split('\\').join('/'));
/** The stylesheets a built page links, as paths from site/. */
// 404.html links from the site's root, /ggds/ (GitHub Pages serves it at any missing address); every other page is relative.
const sheets = (page) => [...readFileSync(join(site, page), 'utf8').matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => (m[1].startsWith('/ggds/') ? m[1].slice('/ggds/'.length) : posix.normalize(posix.join(posix.dirname(page), m[1]))));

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
      // The examples of opt-in parts load their bundle too; their link targets (links/) are plain pages.
      const bundle = /^examples\/(app-bar|row|sheet|action-bar|install)\/(?!links\/)/.test(page) ? 'assets/ggds-app.css'
        : /^examples\/motion\/(?!links\/)/.test(page) ? 'assets/ggds-motion.css' : null;
      assert.deepEqual(links, ['assets/ggds.css', 'assets/examples.css', ...(bundle ? [bundle] : []), ...(themes ? ['assets/themes/themes.css'] : [])], page);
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
    // The app frame's stylesheet, for the examples of a website in the app frame (0.7.0), then the showcase's own.
    for (const h of links.slice(2)) assert.match(h, /^assets\/(showcase\/[a-z0-9-]+|ggds-app)\.css$/, page);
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

// The documentation's own CSS: docs/css/*.css (joined per page type into assets/docs*.css), the homepage's
// (docs/home.mjs) and the website builder's (docs/builder.mjs). Not here: examples.css, exit-bar.css and
// example-sites.css, which hold the few rules the bare pages had from docs.css, copied unchanged, and the woven
// stylesheets (docs/woven.mjs), which stages 2 and 3 of the docs redesign (0.6.2) remove.
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
async function docsSources() {
  const { homeCss } = await import('../../docs/home.mjs');
  const { BUILDER_CSS } = await import('../../docs/builder.mjs');
  const { themes } = await import('../../packages/themes/index.mjs');
  const dir = join(root, 'docs', 'css');
  // The one exception (D19, kept as it is in stage 9): the institution picker (on themes.html since stage 3) sets
  // GGDS's institution colours (and registers them, to animate them), as a theme does. Those declarations are left out
  // here, with each institution's dot in its own colour; everything else in home.css is held to the same rules.
  const picker = (css) => css.replace(/@property --ggds-color-institution(?:-deep)? \{[^}]*\}/g, '')
    .replace(/:root:not\(\[data-ggds-theme\]\):has\([^)]*\) \{[^}]*\}/g, '')
    .replace(/\.home-theme__dot--[\w-]+ \{ background: #[0-9a-f]{6}; \}/gi, '')
    .replace(/transition: --ggds-color-institution[^;]*;/g, '')
    .replace(/--ggds-color-institution(?:-deep)?: [^;]+;/g, '');
  return [...readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => [`docs/css/${f}`, readFileSync(join(dir, f), 'utf8')]),
    ['docs/home.mjs', picker(homeCss(themes))], ['docs/builder.mjs', BUILDER_CSS]];
}

test('the docs CSS has no .ggds- selector and sets no --ggds-* property', async () => {
  for (const [name, source] of await docsSources()) {
    const css = strip(source);
    assert.doesNotMatch(css, /\.ggds-/, `${name}: a .ggds- selector`);
    assert.doesNotMatch(css, /--ggds-[\w-]+\s*:/, `${name}: sets a --ggds-* property`);
    // GGDS appears only in var(--ggds-…), to use GGDS's tokens, in the guard that keeps docs styles off GGDS
    // elements ([class*="ggds-"]), and in reading GGDS's theme attribute ([data-ggds-theme]), never to style them.
    const rest = css.replace(/var\(--ggds-[\w-]+/g, '').replace(/\[class\*="ggds-"\]/g, '').replace(/\[data-ggds-theme[^\]]*\]/g, '').replace(/url\([^)]*\)/g, '');
    assert.doesNotMatch(rest, /ggds-/, `${name}: names GGDS other than through its tokens`);
  }
});

test('colours that are GGDS tokens are used as tokens, var(--ggds-*), never copied', async () => {
  const ggds = readFileSync(join(root, 'packages', 'css', 'dist', 'ggds.css'), 'utf8');
  const tokens = new Map();
  for (const [, name, hex] of ggds.matchAll(/(--ggds-color-[\w-]+): (#[0-9a-f]{6})\b/gi)) if (!tokens.has(hex.toLowerCase())) tokens.set(hex.toLowerCase(), name);
  const long = (hex) => (hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex).toLowerCase();
  for (const [name, source] of await docsSources()) {
    // A colour given as a token's fallback, var(--ggds-x, #fff), is the token.
    const copied = [...strip(source).replace(/var\(--ggds-[\w-]+,[^)]*\)/g, '').matchAll(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi)].map((m) => long(m[0])).filter((h) => tokens.has(h)).map((h) => `${h} is ${tokens.get(h)}`);
    assert.deepEqual([...new Set(copied)], [], name);
  }
});

test('the docs font is set on the documentation\'s own chrome, never on body, html or a GGDS class', () => {
  const base = strip(readFileSync(join(root, 'docs', 'css', 'base.css'), 'utf8'));
  for (const [, selector] of base.matchAll(/([^{}]+)\{[^}]*font-family:\s*var\(--docs-font-text\)/g)) {
    for (const s of selector.split(',').map((x) => x.trim())) assert.match(s, /^\.docs-[\w-]+$/, `font on ${s}`);
  }
  assert.match(base, /@layer docs-reset \{\s*:where\(\[class\*="ggds-"\]:not\(\[class\*="docs-"\]\)\) \{\s*font-family: var\(--ggds-font-family-sans\);/);
  assert.match(base, /font-display: optional;/);
});

// Page weight. Government websites and the people who read these pages are often on low-cost phones and costly data:
// every documentation page, HTML plus every stylesheet it loads, each compressed with gzip -9, stays within 30 KB.
// GGDS's own ggds.css (the file the site serves) is counted separately, as are the font and the scripts.
const gz = (file) => gzipSync(readFileSync(file), { level: 9 }).length;
const BUDGET = 30 * 1024;
// Pages already over 30 KB on main (0.6.0): developers.html 35,292, index.html 33,957 and changelog.html 33,110.
// Splitting the docs CSS by page type brought the last two within 30 KB; stage 9 brought developers.html within it
// (its framework logos are files, 0.6.2), so no page has an exception. What's new has its own stylesheet
// (docs-changelog.css) and grows with every release: when it nears 30 KB, split it by version.
const OVER_ON_MAIN = {};
// The owner's own target for the homepage (stage 3): 24 KB, leaving room for 0.6.2 inside the 30 KB budget. 24.5 KB
// from dark mode (0.7.0): themes.css gives every institution theme its light shade (24,668 bytes at the merge).
const TIGHTER = { 'index.html': 24.5 * 1024 };
test('every documentation page, HTML and stylesheets, stays within its budget', (t) => {
  const docs = pages.filter((p) => readFileSync(join(site, p), 'utf8').includes('assets/docs.js"'));
  assert.ok(docs.length > 50);
  const over = [];
  let heaviest = ['', 0];
  for (const page of docs) {
    const css = sheets(page).filter((h) => h !== 'assets/ggds.css').reduce((n, h) => n + gz(join(site, h)), 0);
    const total = gz(join(site, page)) + css;
    if (total > heaviest[1]) heaviest = [page, total];
    const ceiling = OVER_ON_MAIN[page]?.ceiling ?? TIGHTER[page] ?? BUDGET;
    if (total > ceiling) over.push(`${page}: ${total} bytes, over ${ceiling}`);
  }
  t.diagnostic(`heaviest: ${heaviest[0]}, ${heaviest[1]} bytes; ggds.css ${gz(join(site, 'assets', 'ggds.css'))} bytes, counted separately`);
  assert.deepEqual(over, []);
});

test('the font, the documentation\'s scripts and the search index stay within their ceilings', (t) => {
  const size = (f) => statSync(join(site, f)).size;
  const font = size('assets/fonts/noto-sans-ggds-docs.woff2');
  const js = ['assets/docs.js', 'assets/theme-pref.js', 'assets/home.js'].reduce((n, f) => n + gz(join(site, f)), 0);
  t.diagnostic(`font ${font} bytes; docs scripts ${js} bytes gzip`);
  assert.ok(font <= 50_000, `font: ${font} bytes`);
  // The docs scripts are 5,962 bytes gzip on main.
  assert.ok(js <= 8_000, `docs scripts: ${js} bytes gzip`);
  // Search (stage 7) loads only when it is used: search.js and the first level of the index the first time the
  // masthead's field gets focus, the whole text on the search page or when the titles are not enough. The whole
  // text was one file of 111,788 bytes gzip on main, loaded by the search page only.
  const search = gz(join(site, 'assets', 'search.js'));
  const titles = [size('assets/search-titles.json'), gz(join(site, 'assets', 'search-titles.json'))];
  const full = gz(join(site, 'assets', 'search-index.json'));
  t.diagnostic(`search.js ${search} bytes gzip; search-titles.json ${titles[0]} bytes, ${titles[1]} gzip; search-index.json ${full} bytes gzip`);
  assert.ok(search <= 7_000, `search.js: ${search} bytes gzip`);
  assert.ok(titles[0] <= 70_000, `search-titles.json: ${titles[0]} bytes`);
  assert.ok(titles[1] <= 16_000, `search-titles.json: ${titles[1]} bytes gzip`);
  // The full text loads only when the titles cannot answer a search. 0.6.2 adds pages (colour, typography) and
  // guide text, 117.5 KB at the merge of stages 7 to 9; the ceiling leaves room for one release's growth. 0.7.0's
  // first text (dark mode, staying up to date) brings it to 126 KB, so the ceiling moves to 130 KB for 0.7.0. The
  // app frame's pages (app bar, row, sheet, action bar, install card) and the 0.7.0 components to come move it to
  // 140 KB. Past that, the plan was to split the text by section so a search loads only the part it needs; tried in
  // 0.7.0 and measured on 324 searches, it loaded more, not less: the common words people search for are in every
  // section, so most searches needed every part, and parts compress less well than one file (155 KB against 140 KB),
  // plus a word list to choose them (20 KB). One file stays, and the ceiling moves to 145 KB for 0.7.0's last pages.
  // 0.7.1's pages (page builders, the roadmap) bring it to 146 KB, so the ceiling moves to 150 KB.
  assert.ok(full <= 150_000, `search-index.json: ${full} bytes gzip`);
  // The homepage's map (regions.js, stage 3) loads on the homepage only, with its own ceiling.
  const map = gz(join(site, 'assets', 'regions.js'));
  t.diagnostic(`homepage map script ${map} bytes gzip`);
  assert.ok(map <= 5_000, `regions.js: ${map} bytes gzip`);
  // The index pages' name box, chips and previews (catalogue.js, stage 5) load on those pages only, with their own ceiling, and
  // each index page's previews come in one bundle, fetched when the first card is near the screen.
  const catalogue = gz(join(site, 'assets', 'catalogue.js'));
  const previews = gz(join(site, 'assets', 'previews', 'components.json'));
  t.diagnostic(`index pages' script ${catalogue} bytes gzip; components preview bundle ${previews} bytes gzip`);
  assert.ok(catalogue <= 3_500, `catalogue.js: ${catalogue} bytes gzip`);
  assert.ok(previews <= 12_000, `previews/components.json: ${previews} bytes gzip`);
  // The previews and the journey strips (previews.js, stage 6) load on the components index and the pattern pages, and
  // each pattern page's strip comes in one small bundle.
  const strips = gz(join(site, 'assets', 'previews.js'));
  const bundles = readdirSync(join(site, 'assets', 'previews', 'patterns')).map((f) => [f, gz(join(site, 'assets', 'previews', 'patterns', f))]);
  t.diagnostic(`previews.js ${strips} bytes gzip; pattern bundles ${bundles.map(([f, n]) => `${f} ${n}`).join(', ')}`);
  assert.ok(strips <= 2_500, `previews.js: ${strips} bytes gzip`);
  assert.equal(bundles.length, 13);
  for (const [f, n] of bundles) assert.ok(n <= 4_000, `previews/patterns/${f}: ${n} bytes gzip`);
  // "Where it's used" on component pages (stage 9): one small bundle for each component that a pattern uses.
  const used = readdirSync(join(site, 'assets', 'previews', 'components')).map((f) => [f, gz(join(site, 'assets', 'previews', 'components', f))]);
  t.diagnostic(`"Where it's used" bundles: ${used.length}, the largest ${Math.max(...used.map(([, n]) => n))} bytes gzip`);
  for (const [f, n] of used) assert.ok(n <= 5_000, `previews/components/${f}: ${n} bytes gzip`);
  // The website builder's own script loads on builder.html only, with the starter's modules it imports (the code that
  // makes the website, the same as @ggds/create's). It was 12,081 bytes gzip in 0.6.1; 0.6.2 adds Check your answers,
  // Remove your answers and the phone folds (14,950).
  const builder = gz(join(site, 'assets', 'builder', 'builder.js'));
  t.diagnostic(`builder.js ${builder} bytes gzip`);
  assert.ok(builder <= 16_000, `builder.js: ${builder} bytes gzip`);
});

// Contrast, measured (WCAG 2.2 relative luminance), not judged by eye: every docs colour pair used for text has at
// least 4.5:1. The docs tokens are read from docs/css/base.css, and GGDS's from ggds.css, so a change to either is
// checked here.
test('every docs colour pair used for text has at least 4.5:1 contrast', async () => {
  const { contrast } = await import('../../packages/tokens/lib.mjs');
  // The documentation is light, so GGDS's dark-mode values (data-ggds-mode, opt-in) are left out of what is measured.
  const ggds = readFileSync(join(root, 'packages', 'css', 'dist', 'ggds.css'), 'utf8')
    .replace(/:root\[data-ggds-mode="dark"\][^{]*\{[^}]*\}/, '')
    .replace(/@media \(prefers-color-scheme: dark\) \{\s*:root\[data-ggds-mode="auto"\][^{]*\{[^}]*\}\s*\}/, '');
  assert.doesNotMatch(ggds, /data-ggds-mode="(dark|auto)"\]\s*\{/, 'the dark-mode token blocks are left out');
  const base = strip(readFileSync(join(root, 'docs', 'css', 'base.css'), 'utf8'));
  const decls = new Map([...`${ggds}\n${base}`.matchAll(/(--(?:ggds|docs)-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const value = (v) => { for (let i = 0; i < 5 && /^var\(/.test(v); i++) v = decls.get(v.match(/^var\((--[\w-]+)\)$/)[1]); return v; };
  const tok = (name) => { const v = value(decls.get(name) ?? name); assert.match(v ?? '', /^#[0-9a-f]{6}$/i, `${name} is a colour (${v})`); return v; };
  const white = '#ffffff';
  const pairs = [
    ['--docs-ink', '--docs-paper'], ['--docs-ink', '--docs-paper-2'], ['--docs-ink', white],
    ['--docs-ink-2', '--docs-paper'], ['--docs-ink-2', '--docs-paper-2'], ['--docs-ink-2', white],
    ['--docs-muted', '--docs-paper'], ['--docs-muted', '--docs-paper-2'], ['--docs-muted', white],
    ['--docs-blue', '--docs-paper'], ['--docs-blue', '--docs-paper-2'], ['--docs-blue', white],
    ['--docs-deep', '--docs-paper'], ['--docs-deep', white],
    ['--docs-code-text', '--docs-code-bg'],
    // Inline code chips: GGDS's brand-900 on brand-50.
    ['--ggds-color-brand-900', '--ggds-color-brand-50'],
    // The masthead and footer (stage 2): the draft tag, its hover, the search placeholder, the footer's text.
    ['--ggds-color-status-warning-strong', '--docs-paper'], ['#5a3700', '--docs-paper'], ['#5f6b7d', white],
    [white, '--docs-deep'], ['#dce7ef', '--docs-deep'],
    // Search results (stage 7): a matching word is marked in the muted line under each result.
    ['--docs-muted', '#fdeea0'], ['--docs-ink', '#fdeea0'],
  ];
  const low = [];
  for (const [fg, bg] of pairs) {
    const ratio = contrast(fg.startsWith('#') ? fg : tok(fg), bg.startsWith('#') ? bg : tok(bg));
    if (ratio < 4.5) low.push(`${fg} on ${bg}: ${ratio.toFixed(2)}:1`);
  }
  // Code colours on the code panel, and the language label on its bar.
  for (const [, cls, colour] of base.matchAll(/\.(tk-[\w-]+)[^{]*\{ color: (#[0-9a-f]{6});/gi)) {
    const ratio = contrast(colour, tok('--docs-code-bg'));
    if (ratio < 4.5) low.push(`${cls} ${colour} on the code panel: ${ratio.toFixed(2)}:1`);
  }
  const lang = base.match(/\.docs-codeblock__lang \{[^}]*color: (#[0-9a-f]{6})/i)[1];
  if (contrast(lang, tok('--docs-code-bar')) < 4.5) low.push(`code language label: ${contrast(lang, tok('--docs-code-bar')).toFixed(2)}:1`);
  // Parts of the interface (3:1): the search field's border on the paper, the menu button's border, the current
  // section's line, the draft tag's border.
  for (const [fg, bg] of [['--ggds-color-border-control', '--docs-paper'], ['--docs-ink', '--docs-paper'], ['--docs-blue', '--docs-paper'], ['--ggds-color-status-warning-strong', '--docs-paper']]) {
    const ratio = contrast(tok(fg), tok(bg));
    if (ratio < 3) low.push(`interface ${fg} on ${bg}: ${ratio.toFixed(2)}:1`);
  }
  assert.deepEqual(low, []);
});
