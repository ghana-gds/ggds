// Updates from GGDS's releases (packages/wordpress/src/updater.php), in a real WordPress with a stand-in for GitHub
// (compose.updates.yml). The theme and GGDS Switch are installed from zips of the working tree, then:
//   1. the same version as the release: nothing offered;
//   2. a patch release: offered for both, and allowed to install by itself, unless GGDS_AUTO_UPDATE is false;
//   3. a zip that does not match SHA256SUMS: refused, and the installed version stays;
//   4. the same patch release, matching: installed;
//   5. a minor release: offered, but installed by itself only when the administrator turned that on;
//   6. GGDS_UPDATES false: nothing asked, nothing offered.
// Run by scripts/test-wordpress.mjs (all of it, or --updates).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const wordpress = join(here, '..');
const PLUGIN = 'ggds-switch/ggds-switch.php';

export async function updateTests({ root }) {
  if (!existsSync(join(wordpress, 'ggds', 'assets', 'ggds.min.css'))) throw new Error('updates: run pnpm run build first');
  const { version } = JSON.parse(readFileSync(join(wordpress, '..', 'css', 'package.json'), 'utf8'));
  const [major, minor, patch] = version.split('.').map(Number);
  const next = `${major}.${minor}.${patch + 1}`;
  const nextMinor = `${major}.${minor + 1}.0`;

  const dir = mkdtempSync(join(tmpdir(), 'ggds-updates-'));
  // mkdtemp makes it 0700, for this user only; the WordPress containers read it as www-data (33). Docker Desktop on a Mac
  // ignores that, Linux (CI) does not: without this, wp-cli cannot see /data/current-<v>.zip ("Invalid slug provided").
  chmodSync(dir, 0o755);
  const env = { ...process.env, GGDS_RELEASE_DIR: dir };
  const compose = ['compose', '-f', 'packages/wordpress/test/compose.updates.yml'];
  const docker = (...args) => execFileSync('docker', [...compose, ...args], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' }).trim();
  const wp = (...args) => docker('run', '--rm', 'cli', 'wp', ...args);
  const php = (code) => wp('eval', code);

  /** ggds-wordpress-<v>.zip and ggds-switch-<v>.zip, as the release makes them, with <v> in their headers. */
  const zips = (v, prefix = '') => {
    const stage = mkdtempSync(join(tmpdir(), 'ggds-stage-'));
    cpSync(join(wordpress, 'ggds'), join(stage, 'ggds'), { recursive: true });
    cpSync(join(wordpress, 'ggds-switch'), join(stage, 'ggds-switch'), { recursive: true });
    const set = (file, pattern) => writeFileSync(file, readFileSync(file, 'utf8').replace(pattern, (m, head) => `${head}${v}`));
    set(join(stage, 'ggds', 'style.css'), /^(Version: ).*$/m);
    set(join(stage, 'ggds-switch', 'ggds-switch.php'), /^( \* Version: +).*$/m);
    const names = { theme: `${prefix || 'ggds-wordpress-'}${v}.zip`, plugin: `${prefix ? `${prefix}switch-` : 'ggds-switch-'}${v}.zip` };
    execFileSync('zip', ['-X', '-q', '-r', join(dir, names.theme), 'ggds', '-x', 'ggds/.*'], { cwd: stage });
    execFileSync('zip', ['-X', '-q', '-r', join(dir, names.plugin), 'ggds-switch', '-x', 'ggds-switch/.*'], { cwd: stage });
    rmSync(stage, { recursive: true, force: true });
    return names;
  };
  const sha = (name) => createHash('sha256').update(readFileSync(join(dir, name))).digest('hex');
  /** The stand-in GitHub's latest release: v, its two zips and SHA256SUMS (wrong for both zips when tampered). */
  const release = (v, { tampered = false, fresh = true } = {}) => {
    const names = [`ggds-wordpress-${v}.zip`, `ggds-switch-${v}.zip`];
    if (!existsSync(join(dir, names[0]))) zips(v);
    writeFileSync(join(dir, 'SHA256SUMS'), names.map((n) => `${tampered ? '0'.repeat(64) : sha(n)}  ${n}`).join('\n') + '\n');
    const download = (name) => ({ name, browser_download_url: `http://releases:8080/download/${name}` });
    writeFileSync(join(dir, 'latest.json'), JSON.stringify({
      tag_name: `v${v}`, html_url: `https://github.com/ghana-gds/ggds/releases/tag/v${v}`,
      assets: [...names, 'SHA256SUMS'].map(download),
    }));
    if (!fresh) return;
    // Ask again: forget the cached release and WordPress's last check.
    wp('transient', 'delete', 'ggds_update_release');
    wp('transient', 'delete', 'update_plugins', '--network');
    wp('transient', 'delete', 'update_themes', '--network');
  };
  const offered = () => php(`wp_update_plugins(); wp_update_themes();
    $p = get_site_transient( 'update_plugins' )->response['${PLUGIN}']->new_version ?? 'none';
    $t = get_site_transient( 'update_themes' )->response['ggds']['new_version'] ?? 'none';
    echo "$p $t";`);
  const auto = (v, chosen = false) => php(`$c = ${chosen ? 'true' : 'false'};
    $p = apply_filters( 'auto_update_plugin', $c, (object) array( 'plugin' => '${PLUGIN}', 'new_version' => '${v}' ) );
    $t = apply_filters( 'auto_update_theme', $c, (object) array( 'theme' => 'ggds', 'new_version' => '${v}' ) );
    echo var_export( $p, true ) . ' ' . var_export( $t, true );`);
  const installed = () => `${wp('plugin', 'get', 'ggds-switch', '--field=version')} ${wp('theme', 'get', 'ggds', '--field=version')}`;
  const update = () => {
    for (const args of [['plugin', 'update', 'ggds-switch'], ['theme', 'update', 'ggds']]) {
      try { wp(...args); } catch { /* a refused update is checked through the installed version */ }
    }
  };

  let status = 1;
  try {
    docker('down', '-v', '--remove-orphans');
    zips(version, 'current-');
    release(version, { fresh: false });
    docker('up', '-d', '--wait', 'db', 'wordpress', 'releases');
    for (let i = 0; ; i++) {
      try { wp('core', 'version'); break; } catch (error) { if (i > 60) throw error; }
      await new Promise((r) => setTimeout(r, 1000));
    }
    wp('core', 'install', '--url=http://wordpress', '--title=Updates', '--admin_user=admin', '--admin_password=admin-password-not-secret',
      '--admin_email=webmaster@example.gov.gh', '--skip-email');
    wp('config', 'set', 'GGDS_UPDATE_API', 'http://releases:8080/latest');
    wp('theme', 'install', `/data/current-${version}.zip`, '--activate');
    wp('plugin', 'install', `/data/current-switch-${version}.zip`, '--activate');
    assert.equal(installed(), `${version} ${version}`);

    release(version);
    assert.equal(offered(), 'none none', 'the installed version is the latest: nothing to offer');

    release(next);
    assert.equal(offered(), `${next} ${next}`, 'a patch release is offered for GGDS Switch and the theme');
    assert.equal(auto(next), 'true true', 'a patch release installs by itself');
    wp('config', 'set', 'GGDS_AUTO_UPDATE', 'false', '--raw');
    assert.equal(auto(next, true), 'false false', 'GGDS_AUTO_UPDATE false: never by itself');
    wp('config', 'delete', 'GGDS_AUTO_UPDATE');

    release(next, { tampered: true });
    offered();
    update();
    assert.equal(installed(), `${version} ${version}`, 'a zip that does not match SHA256SUMS is not installed');

    release(next);
    offered();
    update();
    assert.equal(installed(), `${next} ${next}`, 'a zip that matches SHA256SUMS is installed');

    release(nextMinor);
    assert.equal(offered(), `${nextMinor} ${nextMinor}`, 'a minor release is offered');
    assert.equal(auto(nextMinor), 'false false', 'a minor release does not install by itself');
    assert.equal(auto(nextMinor, true), 'true true', 'unless the administrator turned automatic updates on');

    wp('config', 'set', 'GGDS_UPDATES', 'false', '--raw');
    release(nextMinor);
    assert.equal(offered(), 'none none', 'GGDS_UPDATES false: nothing offered');
    status = 0;
    console.log(`updates: offered, verified against SHA256SUMS, patch releases automatic (${version} → ${next} → ${nextMinor})`);
  } catch (error) {
    console.error(error.stderr ?? '', error);
  } finally {
    try { docker('down', '-v', '--remove-orphans'); } catch { /* already down */ }
    rmSync(dir, { recursive: true, force: true });
  }
  return status;
}
