// npx @ggds/create (packages/create): the website builder on the command line. From saved settings it makes the
// same website the builder makes, with the GGDS files in it; it will not write over a folder with files in it; it
// says what is wrong with settings in plain words; --update moves a changed website to its GGDS without touching
// the pages; each --stack makes its own kind of project; and --logo puts the logo in the website.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { starterFiles } from '../../docs/starter.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const pkg = join(root, 'packages', 'create');
const bin = join(pkg, 'bin', 'create.mjs');
const built = { skip: !existsSync(join(root, 'packages', 'css', 'dist', 'ggds.min.css')) && 'run pnpm run build' };
const { version } = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
const SITE = { name: 'Ghana Roads Authority', short: 'gra', purpose: 'We build roads.', host: 'www.roads.gov.gh', phone: '0302 123 456', email: 'info@roads.gov.gh', theme: 'nca', parts: { jobs: false } };

const create = (cwd, ...args) => spawnSync(process.execPath, [bin, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

test('from saved settings: the builder’s website, with GGDS, and it will not write over files', built, () => {
  execFileSync(process.execPath, [join(pkg, 'build.mjs')], { cwd: root, stdio: 'ignore' });
  const dir = mkdtempSync(join(tmpdir(), 'ggds-create-'));
  try {
    writeFileSync(join(dir, 'settings.json'), JSON.stringify(SITE));
    const made = create(dir, '--from', 'settings.json');
    assert.equal(made.status, 0, made.stderr);
    assert.match(made.stdout, /Made gra-website\/: 27 pages for Ghana Roads Authority/);
    const out = join(dir, 'gra-website');
    for (const [file, text] of Object.entries(starterFiles({ version, site: SITE }))) assert.equal(readFileSync(join(out, file), 'utf8'), text, file);
    for (const f of ['ggds/ggds.min.css', 'ggds/auto.js', 'ggds/index.js', 'ggds/themes/nca.css', 'LICENSE', 'LICENSE.md']) assert.ok(existsSync(join(out, f)), f);
    assert.ok(!existsSync(join(out, 'ggds', 'LICENSE')), 'the licences are at the top of the website, not in ggds/');

    const again = create(dir, '--from', 'settings.json');
    assert.equal(again.status, 1);
    assert.match(again.stderr, /already has files in it.*--update gra-website/s);

    // --update: a newer GGDS for a website someone has changed. Their pages stay as they are.
    writeFileSync(join(out, 'index.html'), '<p>Our own homepage</p>');
    writeFileSync(join(out, 'ggds', 'ggds.min.css'), '/* an old GGDS */');
    writeFileSync(join(out, 'ggds-site.json'), JSON.stringify({ ...SITE, ggds: '0.0.1' }));
    const updated = create(dir, '--update', 'gra-website');
    assert.equal(updated.status, 0, updated.stderr);
    assert.equal(readFileSync(join(out, 'index.html'), 'utf8'), '<p>Our own homepage</p>');
    assert.equal(readFileSync(join(out, 'ggds', 'ggds.min.css'), 'utf8'), readFileSync(join(root, 'packages', 'css', 'dist', 'ggds.min.css'), 'utf8'));
    assert.equal(JSON.parse(readFileSync(join(out, 'ggds-site.json'), 'utf8')).ggds, version);

    // --check: up to date, a patch release, a minor release (with GGDS_LATEST standing in for npm).
    const check = (latest) => spawnSync(process.execPath, [bin, '--check', 'gra-website'], { cwd: dir, encoding: 'utf8', env: { ...process.env, GGDS_LATEST: latest } });
    const [ma, mi, pa] = version.split('.').map(Number);
    const same = check(version);
    assert.equal(same.status, 0, same.stderr);
    assert.match(same.stdout, new RegExp(`GGDS ${version}, up to date`));
    const patch = check(`${ma}.${mi}.${pa + 1}`);
    assert.equal(patch.status, 1);
    assert.match(patch.stdout, new RegExp(`npx @ggds/create@${ma}\\.${mi}\\.${pa + 1} --update gra-website`));
    assert.match(patch.stdout, /patch release/);
    assert.match(check(`${ma}.${mi + 1}.0`).stdout, /Changes you need to make/);
    assert.match(spawnSync(process.execPath, [bin, '--check', 'nowhere'], { cwd: dir, encoding: 'utf8' }).stderr, /not a GGDS website/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('settings with problems: each one in plain words, and nothing made', built, () => {
  const dir = mkdtempSync(join(tmpdir(), 'ggds-create-'));
  try {
    writeFileSync(join(dir, 'bad.json'), JSON.stringify({ name: 'An Agency', short: 'A-B-C-D-E-F-G', host: 'not an address', theme: 'purple' }));
    const r = create(dir, '--from', 'bad.json');
    assert.equal(r.status, 1);
    for (const m of ['Initials must be 1 to 6 letters', 'Enter an address like www.example.gov.gh', 'Enter the email address people should use', 'Choose a theme from the list']) assert.ok(r.stderr.includes(m), m);
    const none = create(dir);
    assert.equal(none.status, 1);
    assert.match(none.stderr, /--from ggds-site\.json, or run this in a terminal/);
    assert.match(create(dir, '--update', 'nowhere').stderr, /not a GGDS website/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('-h shows the help, as --help does', built, () => {
  const r = create(tmpdir(), '-h');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /npm init @ggds/);
  assert.match(r.stdout, /--stack <kind>/);
});

test('a --logo that is not there: said in plain words, and nothing made', built, () => {
  const dir = mkdtempSync(join(tmpdir(), 'ggds-create-'));
  try {
    writeFileSync(join(dir, 'settings.json'), JSON.stringify(SITE));
    const r = create(dir, '--from', 'settings.json', '--logo', 'no-such-logo.svg');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /^ggds-create: --logo no-such-logo\.svg: there is no such file/);
    assert.doesNotMatch(r.stderr, /\n\s+at /, 'no stack trace');
    assert.ok(!existsSync(join(dir, 'gra-website')), 'nothing made');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('--update with settings it cannot read: said in plain words, before anything is changed', built, () => {
  const dir = mkdtempSync(join(tmpdir(), 'ggds-create-'));
  try {
    writeFileSync(join(dir, 'settings.json'), JSON.stringify(SITE));
    assert.equal(create(dir, '--from', 'settings.json').status, 0);
    const out = join(dir, 'gra-website');
    writeFileSync(join(out, 'ggds', 'ggds.min.css'), '/* an old GGDS */');
    writeFileSync(join(out, 'ggds-site.json'), '{ "name": "Ghana Roads Authority", ');
    const r = create(dir, '--update', 'gra-website');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /^ggds-create: could not read gra-website\/ggds-site\.json: /);
    assert.doesNotMatch(r.stderr, /\n\s+at /, 'no stack trace');
    assert.equal(readFileSync(join(out, 'ggds', 'ggds.min.css'), 'utf8'), '/* an old GGDS */', 'GGDS is left as it was');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('--stack: each framework gets its own project, with GGDS as a package rather than a copy', built, () => {
  const dir = mkdtempSync(join(tmpdir(), 'ggds-create-'));
  try {
    writeFileSync(join(dir, 'settings.json'), JSON.stringify(SITE));
    const expect = {
      next: { file: 'package.json', has: '"@ggds/react"', says: 'in Next.js (React)' },
      astro: { file: 'package.json', has: '"@ggds/astro"', says: 'in Astro' },
      django: { file: 'requirements.txt', has: `ggds-django==${version}`, says: 'in Django' },
      wordpress: { file: 'wordpress-import.xml', has: '<wp:post_type>', says: 'in WordPress' },
    };
    for (const [stack, e] of Object.entries(expect)) {
      const r = create(dir, '--from', 'settings.json', '--stack', stack, '--out', stack);
      assert.equal(r.status, 0, `${stack}: ${r.stderr}`);
      assert.ok(r.stdout.includes(`27 pages for Ghana Roads Authority, with GGDS ${version}, ${e.says}.`), `${stack}: ${r.stdout}`);
      assert.ok(readFileSync(join(dir, stack, e.file), 'utf8').includes(e.has), `${stack}: ${e.file} has ${e.has}`);
      assert.ok(existsSync(join(dir, stack, 'ggds-site.json')), `${stack}: its settings are kept`);
      assert.ok(!existsSync(join(dir, stack, 'ggds')), `${stack}: no copy of GGDS`);
      assert.match(r.stdout, new RegExp(`npx @ggds/create --from ggds-site\\.json --stack ${stack}\\)`), `${stack}: how to make it again`);
    }
    const wrong = create(dir, '--from', 'settings.json', '--stack', 'vue', '--out', 'vue');
    assert.equal(wrong.status, 1);
    assert.match(wrong.stderr, /--stack vue: choose html, next, astro, django, wordpress/);
    assert.ok(!existsSync(join(dir, 'vue')), 'nothing made');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('--logo: copied into the website and kept in its settings; too big or the wrong kind is refused', built, () => {
  const dir = mkdtempSync(join(tmpdir(), 'ggds-create-'));
  try {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>';
    writeFileSync(join(dir, 'settings.json'), JSON.stringify(SITE));
    writeFileSync(join(dir, 'our-logo.svg'), svg);
    const r = create(dir, '--from', 'settings.json', '--logo', 'our-logo.svg', '--out', 'with-logo');
    assert.equal(r.status, 0, r.stderr);
    const out = join(dir, 'with-logo');
    assert.equal(readFileSync(join(out, 'assets', 'logo.svg'), 'utf8'), svg);
    assert.ok(readFileSync(join(out, 'index.html'), 'utf8').includes('assets/logo.svg'), 'the pages show it');
    assert.equal(JSON.parse(readFileSync(join(out, 'ggds-site.json'), 'utf8')).logo, 'assets/logo.svg');

    writeFileSync(join(dir, 'big.png'), Buffer.alloc(200 * 1024 + 1));
    const big = create(dir, '--from', 'settings.json', '--logo', 'big.png', '--out', 'big');
    assert.equal(big.status, 1);
    assert.match(big.stderr, /--logo must be smaller than 200 KB/);
    writeFileSync(join(dir, 'logo.gif'), 'GIF89a');
    const gif = create(dir, '--from', 'settings.json', '--logo', 'logo.gif', '--out', 'gif');
    assert.equal(gif.status, 1);
    assert.match(gif.stderr, /--logo must be an SVG, PNG, JPEG or WebP image/);
    assert.ok(!existsSync(join(dir, 'big')) && !existsSync(join(dir, 'gif')), 'nothing made');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
