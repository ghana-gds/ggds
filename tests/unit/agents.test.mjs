// The agent-readable documentation: the guidance Markdown converter (docs/markdown.mjs), and the built Markdown pages,
// llms.txt and ggds-reference.json (docs/agents.mjs) matching the components, patterns and their component.json.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { htmlToMarkdown } from '../../docs/markdown.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const site = join(root, 'site');
const SITE_URL = 'https://ghana-gds.github.io/ggds/';
const built = existsSync(join(site, 'ggds-reference.json'));
const skip = { skip: !built && 'run pnpm run build first' };

const componentsDir = join(root, 'packages', 'html', 'components');
const patternsDir = join(root, 'packages', 'html', 'patterns');
const dirs = (dir) => readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const componentSlugs = dirs(componentsDir);
const patternSlugs = dirs(patternsDir);
const refs = Object.fromEntries(componentSlugs.map((s) => [s, JSON.parse(readFileSync(join(componentsDir, s, 'component.json'), 'utf8'))]));
const exampleFiles = (dir) => readdirSync(join(dir, 'examples')).filter((f) => f.endsWith('.html'));
const meta = (html) => {
  const m = html.match(/^<!--\s*([\s\S]*?)\s*-->/);
  const data = {};
  if (m) for (const part of m[1].split(';')) { const i = part.indexOf(':'); if (i > 0) data[part.slice(0, i).trim()] = part.slice(i + 1).trim(); }
  return data;
};
const componentMeta = (slug) => meta(readFileSync(join(componentsDir, slug, 'guidance.html'), 'utf8'));
const patternMeta = (slug) => meta(readFileSync(join(patternsDir, slug, 'guidance.html'), 'utf8'));

test('guidance HTML becomes Markdown: paragraphs, headings, lists, tables and code', () => {
  assert.equal(htmlToMarkdown('<p>Use <code>&lt;button&gt;</code> with <a href="field.html">a field</a>.</p>'), 'Use `<button>` with [a field](field.html).\n');
  assert.equal(htmlToMarkdown('<h2>When to use</h2>\n<ul><li>One.</li><li>Two with <strong>bold</strong>.</li></ul>'), '## When to use\n\n- One.\n- Two with **bold**.\n');
  assert.equal(htmlToMarkdown('<ul><li>Outer:<ul><li>Inner</li></ul></li></ul>'), '- Outer:\n    - Inner\n');
  assert.equal(htmlToMarkdown('<ol><li>First</li><li>Second</li></ol>'), '1. First\n2. Second\n');
  assert.equal(
    htmlToMarkdown('<div class="docs-dodont"><div class="docs-dodont__do"><h3>Do</h3><ul><li>This.</li></ul></div><div class="docs-dodont__dont"><h3>Don\'t</h3><ul><li>That.</li></ul></div></div>'),
    "### Do\n\n- This.\n\n### Don't\n\n- That.\n",
  );
  assert.equal(htmlToMarkdown('<pre><code>&lt;b&gt;hi&lt;/b&gt;</code></pre>'), '```\n<b>hi</b>\n```\n');
  assert.equal(htmlToMarkdown('<p>Inline <code>a ` b</code>.</p>'), 'Inline ``a ` b``.\n');
  assert.equal(htmlToMarkdown('<p>Use * and _ and [brackets].</p>'), 'Use \\* and \\_ and \\[brackets\\].\n');
  assert.equal(htmlToMarkdown('<p><a href="a.html">A</a></p>', { resolveHref: (h) => h.replace('.html', '.md') }), '[A](a.md)\n');
  // A comment is dropped, not treated as text.
  assert.equal(htmlToMarkdown('<!-- note -->\n<p>Text.</p>'), 'Text.\n');
});

test('the converter refuses guidance it does not understand, instead of dropping it', () => {
  assert.throws(() => htmlToMarkdown('<table><tr><td>x</td></tr></table>'), /unsupported tag <table>/, 'unknown tag');
  assert.throws(() => htmlToMarkdown('<div class="callout">x</div>'), /is not a guidance class/, 'unknown class');
  assert.throws(() => htmlToMarkdown('<p id="x">text</p>'), /attribute the converter does not know: id/, 'unknown attribute');
  assert.throws(() => htmlToMarkdown('<p>text'), /is not closed/, 'unclosed tag');
  assert.throws(() => htmlToMarkdown('<p>a &bogus; b</p>'), /unknown HTML entity/, 'unknown entity');
});

test('llms.txt lists every component and pattern, and every link in it exists in the built site', skip, () => {
  const llms = readFileSync(join(site, 'llms.txt'), 'utf8');
  assert.match(llms, /^# GGDS:/);
  assert.match(llms, /> GGDS is the shared way to build Government of Ghana websites/);
  for (const slug of componentSlugs) assert.ok(llms.includes(`(${SITE_URL}components/${slug}.md)`) || llms.includes(`(${SITE_URL}components/${slug}.md):`), `llms.txt: component ${slug}`);
  for (const slug of patternSlugs) assert.ok(llms.includes(`(${SITE_URL}patterns/${slug}.md)`), `llms.txt: pattern ${slug}`);
  assert.ok(llms.includes(`${SITE_URL}ggds-reference.json`), 'llms.txt: the reference JSON');
  assert.ok(llms.includes(`${SITE_URL}ggds-site.schema.json`), 'llms.txt: the website settings schema');
  // Every absolute documentation address is a file in site/ (a folder address is its index.html).
  const urls = [...llms.matchAll(/\]\((https:\/\/ghana-gds\.github\.io\/ggds\/[^)]+)\)/g)].map((m) => m[1]);
  assert.ok(urls.length >= componentSlugs.length + patternSlugs.length + 10, `${urls.length} links`);
  for (const raw of urls) {
    let path = decodeURIComponent(new URL(raw).pathname.replace(/^\/ggds\//, ''));
    if (path === '' || path.endsWith('/')) path += 'index.html';
    assert.ok(existsSync(join(site, path)), `llms.txt links to ${raw}, which is not in site/`);
  }
});

test('ggds-reference.json carries every component.json class and state, and every example', skip, () => {
  const ref = JSON.parse(readFileSync(join(site, 'ggds-reference.json'), 'utf8'));
  const version = JSON.parse(readFileSync(join(root, 'packages', 'css', 'package.json'), 'utf8')).version;
  assert.equal(ref.version, version);
  assert.equal(ref.url, SITE_URL);
  assert.deepEqual(ref.components.map((c) => c.slug).sort(), componentSlugs);
  assert.deepEqual(ref.patterns.map((p) => p.slug).sort(), patternSlugs);
  for (const c of ref.components) {
    const source = refs[c.slug];
    const g = componentMeta(c.slug);
    assert.equal(c.name, g.name ?? c.slug, `${c.slug}: name`);
    assert.equal(c.summary, g.summary ?? '', `${c.slug}: summary`);
    assert.equal(c.group, g.group ?? 'Content', `${c.slug}: group`);
    assert.equal(c.status, g.status ?? 'beta', `${c.slug}: status`);
    assert.equal(c.javascript, source.javascript, `${c.slug}: javascript`);
    assert.equal(c.needsJavaScript, source.javascript != null && !/^Optional/.test(source.javascript), `${c.slug}: needsJavaScript`);
    assert.deepEqual(c.classes, source.classes.map(([name, description]) => ({ name, description })), `${c.slug}: classes`);
    assert.deepEqual(c.states, source.states.map(([name, description]) => ({ name, description })), `${c.slug}: states`);
    assert.equal(c.documentation, `${SITE_URL}components/${c.slug}.html`);
    assert.equal(c.markdown, `${SITE_URL}components/${c.slug}.md`);
    assert.equal(c.examples.length, exampleFiles(join(componentsDir, c.slug)).length, `${c.slug}: example count`);
    for (const e of c.examples) assert.ok(e.html.trim().length > 0 && e.title, `${c.slug}/${e.slug}: example`);
    assert.ok(!/docs-state-focus|docs-state-label/.test(c.examples.map((e) => e.html).join('')), `${c.slug}: no documentation-only state markup in the HTML to copy`);
  }
  for (const p of ref.patterns) {
    const g = patternMeta(p.slug);
    assert.equal(p.name, g.name ?? p.slug, `${p.slug}: name`);
    assert.equal(p.summary, g.summary ?? '', `${p.slug}: summary`);
    assert.deepEqual(p.components, (g.components ?? '').split(',').map((s) => s.trim()).filter(Boolean), `${p.slug}: components`);
    assert.equal(p.needsJavaScript, p.components.some((u) => ref.components.find((c) => c.slug === u).needsJavaScript), `${p.slug}: needsJavaScript`);
    assert.equal(p.examples.length, exampleFiles(join(patternsDir, p.slug)).length, `${p.slug}: example count`);
    assert.equal(p.markdown, `${SITE_URL}patterns/${p.slug}.md`);
  }
});

test('every component and pattern has a Markdown twin with its classes and example HTML, linked from the HTML page', skip, () => {
  const ref = JSON.parse(readFileSync(join(site, 'ggds-reference.json'), 'utf8'));
  for (const c of ref.components) {
    const md = readFileSync(join(site, 'components', `${c.slug}.md`), 'utf8');
    assert.ok(md.startsWith(`# ${c.name}\n`), `${c.slug}: title`);
    assert.ok(md.endsWith('\n') && !md.endsWith('\n\n'), `${c.slug}: one trailing newline`);
    for (const cls of c.classes) assert.ok(md.includes(cls.name), `${c.slug}: class ${cls.name}`);
    for (const e of c.examples) assert.ok(md.includes(e.html), `${c.slug}: example ${e.slug} HTML`);
    const html = readFileSync(join(site, 'components', `${c.slug}.html`), 'utf8');
    assert.ok(html.includes(`<link rel="alternate" type="text/markdown" href="${c.slug}.md">`), `${c.slug}: alternate link in the page head`);
    assert.ok(html.includes(`href="${c.slug}.md"`), `${c.slug}: link to the Markdown page`);
  }
  for (const p of ref.patterns) {
    const md = readFileSync(join(site, 'patterns', `${p.slug}.md`), 'utf8');
    assert.ok(md.startsWith(`# ${p.name}\n`), `${p.slug}: title`);
    for (const u of p.components) assert.ok(md.includes(`../components/${u}.md`), `${p.slug}: link to ${u}`);
    for (const e of p.examples) assert.ok(md.includes(e.html), `${p.slug}: example ${e.slug} HTML`);
    const html = readFileSync(join(site, 'patterns', `${p.slug}.html`), 'utf8');
    assert.ok(html.includes(`<link rel="alternate" type="text/markdown" href="${p.slug}.md">`), `${p.slug}: alternate link in the page head`);
    assert.ok(html.includes(`href="${p.slug}.md"`), `${p.slug}: link to the Markdown page`);
  }
});

test('the Markdown pages\' own links resolve to files in the site', skip, () => {
  const missing = [];
  for (const [dir, slugs] of [['components', componentSlugs], ['patterns', patternSlugs]]) {
    for (const slug of slugs) {
      const file = join(site, dir, `${slug}.md`);
      const md = readFileSync(file, 'utf8').replace(/^(`{3,})[^\n]*\n[\s\S]*?\n\1$/gm, ''); // code examples are not links
      for (const [, href] of md.matchAll(/\]\(([^)]+)\)/g)) {
        if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(href)) continue;
        const target = join(site, dir, href.split('#')[0]);
        if (!existsSync(target)) missing.push(`${dir}/${slug}.md → ${href}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});
