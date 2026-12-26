// @ggds/skills: the Agent Skill's frontmatter and instructions, and the reference files copied from the built
// documentation (build:skills), so the package never drifts from site/.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const pkg = join(root, 'packages', 'skills');
const refs = join(pkg, 'references');
const site = join(root, 'site');
const built = existsSync(join(refs, 'llms.txt'));
const skip = { skip: !built && 'run pnpm run build first' };
const pkgJson = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
const cssJson = JSON.parse(readFileSync(join(root, 'packages', 'css', 'package.json'), 'utf8'));

test('the skill has the frontmatter and instructions an agent needs', () => {
  const md = readFileSync(join(pkg, 'SKILL.md'), 'utf8');
  const m = md.match(/^---\n([\s\S]*?)\n---\n([\s\S]+)$/);
  assert.ok(m, 'SKILL.md starts with YAML frontmatter');
  const front = Object.fromEntries(m[1].split('\n').filter((l) => l.trim()).map((l) => {
    const i = l.indexOf(':');
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  }));
  assert.equal(front.name, 'ggds');
  assert.ok(front.description && front.description.length <= 1024, 'description is present and within the 1024-character limit');
  assert.match(front.description, /Government of Ghana/i);
  assert.match(front.description, /GGDS/);
  const body = m[2];
  for (const word of ['npx @ggds/create --from', 'npx @ggds/create --update', 'npx @ggds/check <folder-or-address> --json', 'Example Agency', 'info@example.gov.gh', '030 000 0000', 'Content Security Policy', 'WCAG 2.2 AA']) {
    assert.ok(body.includes(word), `SKILL.md mentions ${word}`);
  }
  // Every fixed path it points to is in the package.
  const paths = [...new Set([...body.matchAll(/references\/[A-Za-z0-9._/-]+/g)].map((x) => x[0]))];
  assert.ok(paths.length >= 5, `${paths.length} reference paths`);
  for (const p of paths) if (!/[<*]/.test(p) && !p.endsWith('/')) assert.ok(existsSync(join(pkg, p)), `SKILL.md → ${p}`);
});

test('the package is publishable with the same version as every other package', () => {
  assert.equal(pkgJson.name, '@ggds/skills');
  assert.equal(pkgJson.version, cssJson.version);
  assert.equal(pkgJson.license, 'Apache-2.0');
  assert.ok(!pkgJson.private, 'not private');
  assert.deepEqual(pkgJson.files, ['SKILL.md', 'references']);
  assert.equal(pkgJson.exports['./SKILL.md'], './SKILL.md');
  assert.equal(pkgJson.exports['./llms.txt'], './references/llms.txt');
  assert.equal(pkgJson.exports['./reference.json'], './references/ggds-reference.json');
  assert.equal(pkgJson.exports['./schema.json'], './references/ggds-site.schema.json');
  assert.match(pkgJson.scripts.prepack, /node build\.mjs/, 'prepack rebuilds the references');
});

test('the skill is wired into the build, npm publishing and the release check', () => {
  const rootScripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts;
  assert.equal(rootScripts['build:skills'], 'node packages/skills/build.mjs');
  assert.match(readFileSync(join(root, 'scripts', 'build.mjs'), 'utf8'), /skills: \['docs'\]/, 'build:skills waits for docs');
  assert.match(readFileSync(join(root, 'scripts', 'publish-npm.mjs'), 'utf8'), /ORDER = \[[^\]]*'skills'\]/, 'publish-npm packs @ggds/skills');
  const release = readFileSync(join(root, '.github', 'workflows', 'release.yml'), 'utf8');
  assert.match(release, /for p in [^;]*\bskills\b[^;]*; do/, 'release.yml checks the version of packages/skills');
});

test('the references are the built documentation, byte for byte, with nothing stale', skip, () => {
  for (const f of ['llms.txt', 'ggds-reference.json', 'ggds-site.schema.json']) {
    assert.deepEqual(readFileSync(join(refs, f)), readFileSync(join(site, f)), `references/${f} matches site/${f}`);
  }
  for (const dir of ['components', 'patterns']) {
    const source = readdirSync(join(site, dir)).filter((f) => f.endsWith('.md')).sort();
    const copied = readdirSync(join(refs, dir)).sort();
    assert.ok(source.length > 0, `site/${dir} has Markdown`);
    assert.deepEqual(copied, source, `references/${dir} lists exactly the site's Markdown`);
    for (const f of source) assert.deepEqual(readFileSync(join(refs, dir, f)), readFileSync(join(site, dir, f)), `references/${dir}/${f}`);
  }
  assert.deepEqual(readdirSync(refs).sort(), ['check.md', 'components', 'ggds-reference.json', 'ggds-site.schema.json', 'llms.txt', 'patterns'], 'no stale files in references/');
  const check = readFileSync(join(refs, 'check.md'), 'utf8');
  for (const word of ['--json', '--strict', '--pages', '--evidence', 'summary', 'exit code', 'skip']) assert.ok(check.includes(word), `check.md mentions ${word}`);
});
