// The built documentation site: works under a strict CSP (no inline script, style or event handler), every page
// has a language and title, and every local link and asset exists.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../../site/', import.meta.url));
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const pages = existsSync(site) ? walk(site).filter((f) => f.endsWith('.html')) : [];
// The example sites are built from the MoCDTI platform folder (GGDS_PLATFORM_DIR). Without it (in CI, for
// instance) the build skips them, and so do the tests that read them.
const exampleSites = existsSync(join(site, 'agencies'));
const needsExampleSites = { skip: !exampleSites && 'example sites not built: no docs/example-sites.json' };

test('the site was built', () => {
  assert.ok(pages.length > 40, `${pages.length} pages; run pnpm run build`);
});

test('no inline scripts, styles, style attributes or event handlers', () => {
  for (const p of pages) {
    const html = readFileSync(p, 'utf8');
    const name = p.slice(site.length);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, `${name}: inline <script>`);
    assert.doesNotMatch(html, /<style\b/i, `${name}: <style>`);
    assert.doesNotMatch(html, /\sstyle=/i, `${name}: style attribute`);
    // Code samples are escaped text: a React example's onClick={…} is not an attribute of the page.
    assert.doesNotMatch(html.replace(/<code\b[\s\S]*?<\/code>/g, ''), /\son[a-z]+=/i, `${name}: event handler attribute`);
  }
});

test('every page has a language, a title and one h1', () => {
  for (const p of pages) {
    const html = readFileSync(p, 'utf8');
    const name = p.slice(site.length);
    assert.match(html, /<html lang="en-GB"( data-ggds-scheme="auto")?>/, name);
    assert.match(html, /<title>[^<]+<\/title>/, name);
    // Example pages of a single component (a footer, a notice) have no h1 of their own.
    if (!name.startsWith('examples/')) assert.equal((html.match(/<h1\b/g) ?? []).length, 1, `${name}: h1 count`);
  }
});

test('every relative link and asset exists', () => {
  const missing = [];
  for (const p of pages) {
    const html = readFileSync(p, 'utf8').replace(/<code>[\s\S]*?<\/code>/g, ''); // markup shown as text
    for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      if (/^([a-z]+:|\/|#)/i.test(url)) continue; // external, site-absolute example paths, fragments
      const target = join(dirname(p), url.split(/[?#]/)[0]);
      if (!exampleSites && target.startsWith(join(site, 'agencies'))) continue;
      if (!existsSync(target)) missing.push(`${p.slice(site.length)} → ${url}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('every theme page variant loads its theme stylesheet', needsExampleSites, () => {
  const agencies = pages.filter((p) => /agencies\/(?!index)[a-z0-9-]+\.html$/.test(p));
  assert.ok(agencies.length >= 12);
  for (const p of agencies) {
    const slug = p.match(/([a-z0-9-]+)\.html$/)[1];
    assert.match(readFileSync(p, 'utf8'), new RegExp(`href="\\.\\./assets/themes/${slug}\\.css"`), slug);
  }
});

test('example sites publish no unconfirmed agency data and are not indexed', { skip: needsExampleSites.skip || process.env.GGDS_EXAMPLE_UNVERIFIED === '1' }, () => {
  const dir = fileURLToPath(new URL('../../site/agencies/', import.meta.url));
  const files = readdirSync(dir, { recursive: true });
  assert.deepEqual(files.filter((f) => /\.(png|jpe?g|svg|webp)$/i.test(f)), [], 'no agency logos copied');
  for (const f of files.filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(join(dir, f), 'utf8');
    assert.match(html, /<meta name="robots" content="noindex, nofollow">/, `${f}: noindex`);
    assert.doesNotMatch(html, /mailto:|tel:|sms:|wa\.me|General enquiries/, `${f}: no contact links`);
    const text = html.replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(text, /[\w.+-]+@[\w-]+\.[\w.]+/, `${f}: no email addresses`);
    assert.doesNotMatch(text.replace(/\b\d{1,2}(?:\.\d+)?:1\b/g, ''), /\+?\d[\d ()-]{6,}\d/, `${f}: no phone numbers`);
  }
});

test('every link on the example sites opens an example page: none points at the real sites\' addresses', needsExampleSites, () => {
  const dir = fileURLToPath(new URL('../../site/agencies/', import.meta.url));
  const absolute = [];
  for (const f of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.html'))) {
    for (const [, url] of readFileSync(join(dir, f), 'utf8').matchAll(/\s(?:href|action)="(\/[^"]*)"/g)) absolute.push(`${f} → ${url}`);
  }
  assert.deepEqual(absolute, []);
});

test('every link in a component example opens a page on this site, never "not found"', () => {
  const dir = fileURLToPath(new URL('../../site/examples/', import.meta.url));
  const absolute = [];
  for (const f of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.html'))) {
    for (const [, url] of readFileSync(join(dir, f), 'utf8').matchAll(/\s(?:href|action)="(\/[^"]*)"/g)) absolute.push(`${f} → ${url}`);
  }
  assert.deepEqual(absolute, []);
});

test('every example site page has a way back to the documentation', needsExampleSites, () => {
  const dir = fileURLToPath(new URL('../../site/agencies/', import.meta.url));
  for (const f of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.html') && f !== 'index.html')) {
    const html = readFileSync(join(dir, f), 'utf8');
    assert.equal((html.match(/class="docs-exit /g) ?? []).length, 2, `${f}: top and bottom bars`);
    assert.match(html, />Back to GGDS documentation</, f);
  }
});

test('each example site shows the drawing its live site shows, with its stylesheet', { skip: needsExampleSites.skip || !existsSync(new URL('../../docs/scenes/scenes.json', import.meta.url)) }, () => {
  const scenes = JSON.parse(readFileSync(new URL('../../docs/scenes/scenes.json', import.meta.url), 'utf8'));
  const dir = fileURLToPath(new URL('../../site/agencies/', import.meta.url));
  for (const slug of Object.keys(scenes)) {
    const html = readFileSync(join(dir, `${slug}.html`), 'utf8');
    assert.match(html, /class="ggds-hero__art"/, slug);
    assert.match(html, new RegExp(`assets/scenes/${slug}\\.css`), slug);
    assert.doesNotMatch(readFileSync(new URL(`../../site/assets/scenes/${slug}.css`, import.meta.url), 'utf8'), /--site-/, `${slug}: platform colours swapped for GGDS tokens`);
  }
});

test('no example site page could pass for the real site: no official banner, web address or "Republic of Ghana"', { skip: needsExampleSites.skip || process.env.GGDS_EXAMPLE_UNVERIFIED === '1' }, () => {
  const dir = fileURLToPath(new URL('../../site/agencies/', import.meta.url));
  for (const f of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(join(dir, f), 'utf8');
    assert.doesNotMatch(html, /class="ggds-banner/, `${f}: identification banner`);
    assert.doesNotMatch(html, /Republic of Ghana|An official website/, `${f}: official wording`);
    assert.doesNotMatch(html.replace(/<[^>]+>/g, ' '), /\b[\w-]+\.(?:gov|org|com)\.gh\b/, `${f}: a web address`);
    if (f !== 'index.html') assert.match(html, /Example built with GGDS/, `${f}: example label in the header`);
  }
});

test('the example sites\' saved settings hold only what may be published, and match the platform', async () => {
  const { SNAPSHOT, cleanForPublishing, platformDir, readPlatform } = await import('../../docs/agencies.mjs');
  const text = readFileSync(SNAPSHOT, 'utf8');
  assert.doesNotMatch(text, /"(logo|contact|domains|legacy\w*|headOffice|email|phone)"/, 'no logos, contacts or addresses');
  assert.doesNotMatch(text, /[\w.+-]+@[\w-]+\.[\w.]+|https?:\/\//, 'no email or web addresses');
  const platform = process.env.GGDS_EXAMPLE_UNVERIFIED === '1' ? null : await readPlatform(platformDir(fileURLToPath(new URL('../../', import.meta.url))));
  if (platform) assert.equal(text, `${JSON.stringify(cleanForPublishing(platform), null, 2)}\n`, 'out of date: run pnpm run sync:examples');
});

test('every component page has its reference sections and a way to report a problem', () => {
  const dir = join(site, 'components');
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.html') && f !== 'index.html')) {
    const html = readFileSync(join(dir, f), 'utf8');
    for (const id of ['use-it', 'classes', 'accessibility-tests', 'changes']) assert.match(html, new RegExp(`id="${id}"`), `${f}: no #${id}`);
    assert.match(html, /Report it on GitHub/, `${f}: no feedback link`);
    assert.match(html, /edit this page/, `${f}: no edit link`);
  }
});

test('there are pattern pages, each with a live example', () => {
  const dir = join(site, 'patterns');
  const files = readdirSync(dir).filter((f) => f.endsWith('.html') && f !== 'index.html');
  assert.ok(files.length >= 3, `${files.length} patterns`);
  for (const f of files) assert.match(readFileSync(join(dir, f), 'utf8'), /<iframe class="docs-frame/, `${f}: no example`);
});

test('every code colour has at least 4.5:1 contrast on the code background, and every code block names its language', async () => {
  const { CODE_COLOURS, CODE_COLOURS_DARK } = await import('../../docs/highlight.mjs');
  const { contrast } = await import('../../packages/tokens/lib.mjs');
  for (const [scheme, set] of [['light', CODE_COLOURS], ['dark', CODE_COLOURS_DARK]]) {
    const { background, ...colours } = set;
    for (const [name, colour] of Object.entries(colours)) assert.ok(contrast(colour, background) >= 4.5, `${scheme} ${name}: ${contrast(colour, background).toFixed(2)}:1`);
  }
  // The code panel takes its colours from GGDS tokens, so the two lists above must be what those tokens resolve to.
  const css = readFileSync(join(site, 'assets', 'docs.css'), 'utf8');
  const ggds = readFileSync(join(site, 'assets', 'ggds.css'), 'utf8');
  const decl = (prop) => ggds.match(new RegExp(`--${prop}: ([^;]+);`))?.[1];
  const resolve = (value, dark) => {
    const v = value.trim();
    const ld = v.match(/^light-dark\((.*)\)$/);
    if (ld) {
      let depth = 0;
      const at = [...ld[1]].findIndex((ch) => {
        depth += ch === '(' ? 1 : ch === ')' ? -1 : 0;
        return ch === ',' && depth === 0;
      });
      return resolve(dark ? ld[1].slice(at + 1) : ld[1].slice(0, at), dark);
    }
    const ref = v.match(/^var\(--([\w-]+)\)$/);
    return ref ? resolve(decl(ref[1]) ?? '', dark) : v.toLowerCase();
  };
  const panel = (prop) => css.match(new RegExp(`--${prop}: (var\\(--ggds-[\\w-]+\\));`))?.[1];
  assert.ok(panel('docs-code-bg'), 'docs.css --docs-code-bg is a GGDS token');
  assert.equal(resolve(panel('docs-code-bg'), false), CODE_COLOURS.background, 'light code background');
  assert.equal(resolve(panel('docs-code-bg'), true), CODE_COLOURS_DARK.background, 'dark code background');
  for (const name of Object.keys(CODE_COLOURS)) if (!['background', 'text', 'lang', 'doctype'].includes(name)) {
    const value = panel(`docs-tk-${name}`);
    assert.ok(value, `docs.css --docs-tk-${name} is a GGDS token`);
    assert.equal(resolve(value, false), CODE_COLOURS[name], `light ${name}`);
    assert.equal(resolve(value, true), CODE_COLOURS_DARK[name], `dark ${name}`);
    assert.match(css, new RegExp(`\\.tk-${name}[^{]*\\{ color: var\\(--docs-tk-${name}\\);`), `docs.css .tk-${name}`);
  }
  for (const p of pages) {
    const html = readFileSync(p, 'utf8');
    const blocks = (html.match(/<pre class="docs-code[ "]/g) ?? []).length;
    const named = (html.match(/<div class="docs-codeblock__bar" data-lang="[a-z]+"><span class="docs-codeblock__lang">[^<]+<\/span>/g) ?? []).length
      + (html.match(/<span class="docs-example__lang">[^<]+<\/span>/g) ?? []).length;
    assert.equal(named, blocks, `${p.slice(site.length)}: every code block has its language`);
  }
});

test('every JSX version of the HTML parses, so it pastes into a React component', async () => {
  const { default: ts } = await import('typescript');
  const unesc = (t) => t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  let count = 0;
  for (const p of pages) {
    const html = readFileSync(p, 'utf8');
    // A code block's JSX pane (a bar, then its <pre>) and an example card's JSX <pre>.
    const panes = [...html.matchAll(/<div class="docs-codeblock__bar" data-lang="jsx">[\s\S]*?<pre[^>]*><code>([\s\S]*?)<\/code><\/pre>/g),
      ...html.matchAll(/<pre [^>]*data-lang="jsx"[^>]*><code>([\s\S]*?)<\/code><\/pre>/g)];
    for (const [, inner] of panes) {
      count++;
      const jsx = unesc(inner);
      const file = ts.createSourceFile('x.tsx', `const x = (${jsx});`, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      assert.deepEqual(file.parseDiagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' ')), [], `${p.slice(site.length)}:\n${jsx.slice(0, 300)}`);
      assert.doesNotMatch(jsx, /\sclass=|\sfor=|<!--/, `${p.slice(site.length)}: HTML left in the JSX`);
    }
  }
  assert.ok(count > 50, `${count} JSX snippets`);
});
