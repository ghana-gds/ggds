// Compares this checkout's build with a reference build of main, to prove that a documentation-only change leaves
// everything government websites receive exactly as it was. Build both first (pnpm run build). No dependencies
// beyond the repository's own Playwright, which is used only for the computed-style check.
//
//   node scripts/compare-docs.mjs                     reference: ../ggds-main, base: origin/main
//   node scripts/compare-docs.mjs --ref <dir> --base <git ref> --no-styles
//
// A release raises the version number in package files and in a few built files (the banner of ggds.min.css, the
// icons' header, the starter zip's name). That is the one difference allowed: this checkout's version is read as the
// reference's before comparing, so a file that differs in anything else still fails.
//
// Checks:
//   1. packages/css/dist/ggds.min.css has the same sha256;
//   2. packages/create/lib/ and packages/create/ggds/ are the same, file by file;
//   3. git diff <base> -- packages/ changes nothing but the version number, and packages/ has no untracked files;
//   4. every file the reference site has is still there, and every in-site #fragment it links to still exists;
//   5. bare pages (examples, showcase, starter preview, example sites): each stylesheet they load is byte-identical
//      to the reference's, or is one of the files that replaced docs.css and holds only rules copied from it;
//   6. bare pages render the same: every element's computed style, at 1440 and 390 pixels wide (with --docs-pages,
//      the documentation's own pages too).
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i === -1 ? fallback : process.argv[i + 1]; };
const ref = resolve(arg('--ref', join(root, '..', 'ggds-main')));
const base = arg('--base', 'origin/main');
const styles = !process.argv.includes('--no-styles');
// --docs-pages: also compare the documentation's own pages (for a change that must not alter the docs' look either).
const docsPages = process.argv.includes('--docs-pages');

const failures = [];
const notes = [];
const check = (name, problems) => {
  console.log(`${problems.length ? 'FAIL' : 'ok  '}  ${name}${problems.length ? ` (${problems.length})` : ''}`);
  for (const p of problems.slice(0, 20)) console.log(`        ${p}`);
  if (problems.length > 20) console.log(`        … and ${problems.length - 20} more`);
  if (problems.length) failures.push(name);
};
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const versionOf = (dir) => JSON.parse(readFileSync(join(dir, 'packages', 'css', 'package.json'), 'utf8')).version;
const esc = (v) => v.replace(/[.]/g, '\\.');
/** This checkout's version, read as the reference's: the one difference a release may make. */
let asRef = (text) => text;
/** A file's sha256 once this checkout's version is read as the reference's (files of the reference: as they are). */
const shaAs = (file) => createHash('sha256').update(asRef(readFileSync(file, 'latin1')), 'latin1').digest('hex');
const walk = (d) => (existsSync(d) ? readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)])) : []);
const rel = (dir, f) => relative(dir, f).split(sep).join('/');

if (!existsSync(join(ref, 'site', 'index.html'))) {
  console.error(`compare-docs: no reference build at ${ref}/site. Make one: git worktree add --detach ${ref} ${base}, then pnpm install and pnpm run build there.`);
  process.exit(2);
}
const [version, refVersion] = [versionOf(root), versionOf(ref)];
if (version !== refVersion) {
  const re = new RegExp(`(?<![0-9.])${esc(version)}(?![0-9])`, 'g');
  asRef = (text) => text.replace(re, refVersion);
}
console.log(`compare-docs: ${root}\n          against ${ref} (git base ${base})\n`);
if (version !== refVersion) console.log(`      version ${version}, reference ${refVersion}: that difference is allowed, and nothing else\n`);

// 1. The stylesheet every government website loads.
{
  const a = join(root, 'packages', 'css', 'dist', 'ggds.min.css');
  const b = join(ref, 'packages', 'css', 'dist', 'ggds.min.css');
  const [ha, hb] = [shaAs(a), sha(b)];
  console.log(`      ggds.min.css sha256 ${sha(a)}${version !== refVersion ? ` (${ha} with the reference's version)` : ''}`);
  check('ggds.min.css is byte-identical', ha === hb ? [] : [`this ${ha}, reference ${hb}`]);
}

// 2. What @ggds/create installs.
for (const part of ['lib', 'ggds']) {
  const a = join(root, 'packages', 'create', part);
  const b = join(ref, 'packages', 'create', part);
  const fa = new Map(walk(a).map((f) => [rel(a, f), shaAs(f)]));
  const fb = new Map(walk(b).map((f) => [rel(b, f), sha(f)]));
  const problems = [];
  if (!fa.size) problems.push(`packages/create/${part} is empty or missing: build first`);
  for (const [f, h] of fb) if (!fa.has(f)) problems.push(`missing: ${f}`); else if (fa.get(f) !== h) problems.push(`differs: ${f}`);
  for (const f of fa.keys()) if (!fb.has(f)) problems.push(`added: ${f}`);
  check(`packages/create/${part}/ is identical (${fb.size} files)`, problems);
}

// 3. No source change under packages/.
{
  // Only lines whose one change is the version number may differ.
  const lines = execFileSync('git', ['diff', '-U0', base, '--', 'packages/'], { cwd: root, encoding: 'utf8' }).split('\n');
  const removed = lines.filter((l) => l.startsWith('-') && !l.startsWith('---')).map((l) => l.slice(1));
  const added = lines.filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => asRef(l.slice(1)));
  const sorted = (x) => JSON.stringify([...x].sort());
  const versionOnly = sorted(removed) === sorted(added);
  const diff = versionOnly ? '' : execFileSync('git', ['diff', '--stat', base, '--', 'packages/'], { cwd: root, encoding: 'utf8' }).trim();
  if (versionOnly && removed.length) console.log(`      packages/: ${removed.length} lines differ, each only in the version number`);
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard', '--', 'packages/'], { cwd: root, encoding: 'utf8' }).trim();
  check(`git diff ${base} -- packages/ changes only the version number`, [...(diff ? diff.split('\n') : []), ...(untracked ? untracked.split('\n').map((f) => `untracked: ${f}`) : [])]);
}

// 4. Every old URL, and every in-site #fragment that a reference page links to.
const siteA = join(root, 'site');
const siteB = join(ref, 'site');
const filesB = walk(siteB).map((f) => rel(siteB, f));
{
  // A file named with the version (the starter zip) is there under this version's name.
  const named = (f) => (version === refVersion ? f : f.split(refVersion).join(version));
  const problems = filesB.filter((f) => !existsSync(join(siteA, f)) && !(f.includes(refVersion) && existsSync(join(siteA, named(f))))).map((f) => `missing: ${f}`);
  check(`every URL of the reference site still exists (${filesB.length} files)`, problems);
}
const idsCache = new Map();
const idsOf = (file) => {
  if (!idsCache.has(file)) idsCache.set(file, existsSync(file) ? new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])) : null);
  return idsCache.get(file);
};
{
  const targets = new Map();
  for (const page of filesB.filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(join(siteB, page), 'utf8');
    for (const [, href] of html.matchAll(/\shref="([^"]*#[^"]+)"/g)) {
      if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(href)) continue;
      const [path, frag] = href.split('#');
      const target = path ? posix.normalize(posix.join(posix.dirname(page), path)) : page;
      if (!target.endsWith('.html') || target.startsWith('..')) continue;
      const key = `${target}#${decodeURIComponent(frag)}`;
      if (!targets.has(key)) targets.set(key, page);
    }
  }
  // Links a page made to its own sections that the 0.6.2 homepage no longer has (the woven story and the "try it"
  // card). Only the old homepage linked to them, so no address anyone was given stops working.
  const REMOVED_ON_PURPOSE = new Set(['index.html#woven-1', 'index.html#home-try-card']);
  const problems = [];
  for (const [key, from] of targets) {
    const [target, frag] = [key.slice(0, key.indexOf('#')), key.slice(key.indexOf('#') + 1)];
    if (!idsOf(join(siteB, target))?.has(frag)) continue; // already broken in the reference: not ours
    if (REMOVED_ON_PURPOSE.has(key) && from === target) continue;
    if (!idsOf(join(siteA, target))?.has(frag)) problems.push(`${key} (linked from ${from})`);
  }
  check(`every in-site #fragment the reference links to still exists (${targets.size})`, problems);
}

// 5. The stylesheets of bare pages. A bare page is one that does not load the documentation's script.
const isBare = (html) => !/assets\/docs\.js"/.test(html);
const bare = filesB.filter((f) => f.endsWith('.html') && isBare(readFileSync(join(siteB, f), 'utf8')));
// The files that took docs.css's place on bare pages, and the one documented change in them: the footer above the
// exit bar is marked docs-exit-host instead of being found with :has().
const REPLACES_DOCS = ['assets/examples.css', 'assets/starter-preview.css', 'assets/example-sites.css'];
const EXIT_HOST = [['.docs-exit-host {', '.ggds-footer:has(~ .docs-exit--bottom) {']];
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
/** A stylesheet's rules as normalised text, one per top-level block (an @media block counts as its inner rules). */
function rules(css) {
  const out = [];
  const text = stripComments(css);
  let depth = 0; let start = 0; let prefix = '';
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      if (depth === 0) { const head = text.slice(start, i).trim(); if (head.startsWith('@media')) { prefix = head; start = i + 1; depth = 1; continue; } }
      depth++;
    } else if (text[i] === '}') {
      depth--;
      if (depth === (prefix ? 1 : 0)) { out.push(`${prefix} ${text.slice(start, i + 1).replace(/\s+/g, ' ').trim()}`.trim()); start = i + 1; }
      if (depth === 0 && prefix) { prefix = ''; start = i + 1; }
    }
  }
  return out;
}
{
  const refDocs = new Set(existsSync(join(siteB, 'assets', 'docs.css')) ? rules(readFileSync(join(siteB, 'assets', 'docs.css'), 'utf8')) : []);
  const problems = [];
  const checkedSheets = new Set();
  const counts = { pages: 0, same: 0, replaced: 0 };
  const sheetsOf = (html, page) => [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => posix.normalize(posix.join(posix.dirname(page), m[1])));
  for (const page of bare) {
    const pathA = join(siteA, page);
    if (!existsSync(pathA)) continue; // reported in 4
    counts.pages++;
    const a = sheetsOf(readFileSync(pathA, 'utf8'), page);
    const b = sheetsOf(readFileSync(join(siteB, page), 'utf8'), page);
    const other = (list) => list.filter((h) => h !== 'assets/docs.css' && !REPLACES_DOCS.includes(h)).join(' ');
    if (other(a) !== other(b)) problems.push(`${page}: loads ${a.join(', ')}; the reference loads ${b.join(', ')}`);
    for (const h of a.filter((x) => REPLACES_DOCS.includes(x))) if (!b.includes(h) && !b.includes('assets/docs.css')) problems.push(`${page}: loads ${h}, but loaded neither it nor docs.css before`);
    for (const h of a) {
      if (checkedSheets.has(h)) continue;
      checkedSheets.add(h);
      if (REPLACES_DOCS.includes(h) && existsSync(join(siteB, h))) {
        // The reference already has this file (0.6.1 onwards): it must be the same, byte for byte.
        counts.same++;
        if (!readFileSync(join(siteA, h)).equals(readFileSync(join(siteB, h)))) problems.push(`${h}: differs from the reference`);
      } else if (REPLACES_DOCS.includes(h)) {
        // The reference still loaded docs.css on bare pages (0.6.0): the new file must be made of docs.css's rules.
        counts.replaced++;
        let css = readFileSync(join(siteA, h), 'utf8');
        for (const [now, was] of EXIT_HOST) css = css.split(now).join(was);
        const missing = rules(css).filter((r) => !refDocs.has(r));
        for (const r of missing) problems.push(`${h}: a rule that is not in the reference docs.css: ${r.slice(0, 90)}`);
      } else if (existsSync(join(siteB, h))) {
        counts.same++;
        if (shaAs(join(siteA, h)) !== sha(join(siteB, h))) problems.push(`${h}: differs from the reference (loaded by ${page})`);
      } else problems.push(`${h}: new stylesheet on ${page}`);
    }
  }
  check(`bare pages load the same stylesheets (${counts.pages} pages, ${counts.same} identical sheets, ${counts.replaced} docs.css replacements made of its own rules)`, problems);
}

// 6. Bare pages render the same: every element's computed style.
if (styles) {
  const { chromium } = await import(join(root, 'node_modules', '@playwright', 'test', 'index.mjs'));
  const serve = (dir, port) => new Promise((done, fail) => {
    const p = spawn(process.execPath, [join(dir, 'scripts', 'serve.mjs')], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
    const until = Date.now() + 10_000;
    const ping = () => fetch(`http://localhost:${port}/index.html`).then(() => done(p), () => (Date.now() > until ? fail(new Error(`no server on ${port}`)) : setTimeout(ping, 100)));
    ping();
  });
  const [portA, portB] = [4291 + Math.floor(Math.random() * 50), 4351 + Math.floor(Math.random() * 50)];
  const servers = [await serve(root, portA), await serve(ref, portB)];
  const browser = await chromium.launch();
  const problems = [];
  const docsProblems = [];
  try {
    const docsList = docsPages ? filesB.filter((f) => f.endsWith('.html') && !bare.includes(f) && existsSync(join(siteA, f))) : [];
    const pages = [...bare.filter((f) => existsSync(join(siteA, f))), ...docsList];
    for (const width of [1440, 390]) {
      const contexts = await Promise.all([portA, portB].map(() => browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })));
      const tabs = await Promise.all(contexts.map((c) => c.newPage()));
      const snapshot = async (tab, port, page) => {
        await tab.goto(`http://localhost:${port}/${page}`, { waitUntil: 'load' });
        await tab.evaluate(() => document.fonts.ready);
        if (docsList.includes(page)) await tab.waitForTimeout(250); // the docs' own scripts settle
        return tab.evaluate(() => [...document.querySelectorAll('body, body *')].map((el, i) => {
          const cs = getComputedStyle(el);
          const decl = [];
          for (let k = 0; k < cs.length; k++) { const n = cs[k]; if (!n.startsWith('--')) decl.push(`${n}:${cs.getPropertyValue(n)}`); }
          return `${i} ${el.tagName} ${decl.join(';')}`;
        }));
      };
      for (const page of pages) {
        const [a, b] = await Promise.all([snapshot(tabs[0], portA, page), snapshot(tabs[1], portB, page)]);
        const into = docsList.includes(page) ? docsProblems : problems;
        if (a.length !== b.length) { into.push(`${width}px ${page}: ${a.length} elements, reference ${b.length}`); continue; }
        const at = a.findIndex((x, i) => x !== b[i]);
        if (at !== -1) {
          const da = new Map(a[at].split(' ').slice(2).join(' ').split(';').map((d) => [d.slice(0, d.indexOf(':')), d]));
          const diff = b[at].split(' ').slice(2).join(' ').split(';').filter((d) => da.get(d.slice(0, d.indexOf(':'))) !== d).slice(0, 3);
          into.push(`${width}px ${page}: element ${at} (${a[at].split(' ')[1]}) differs: reference ${diff.join('; ')}`);
        }
      }
      await Promise.all(contexts.map((c) => c.close()));
    }
    check(`bare pages render the same: computed styles of every element at 1440 and 390 (${pages.length - docsList.length} pages)`, problems);
    if (docsPages) check(`documentation pages render the same (${docsList.length} pages)`, docsProblems);
  } finally {
    await browser.close();
    for (const s of servers) s.kill();
  }
} else notes.push('computed styles not compared (--no-styles)');

for (const n of notes) console.log(`note  ${n}`);
console.log(failures.length ? `\ncompare-docs: ${failures.length} check(s) failed` : '\ncompare-docs: everything government websites receive is unchanged');
process.exit(failures.length ? 1 : 0);
