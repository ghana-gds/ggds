// The WordPress updater (packages/wordpress/src/updater.php) is one file: the theme, GGDS Switch and GGDS Parts carry
// the same copy (packages/wordpress/build.mjs), and each says where its updates come from. The updates themselves are tested
// in a real WordPress: node scripts/test-wordpress.mjs --updates.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const wp = fileURLToPath(new URL('../../packages/wordpress/', import.meta.url));
const read = (...p) => readFileSync(join(wp, ...p), 'utf8');

test('the theme, GGDS Switch and GGDS Parts carry the same updater, and take updates only from GGDS’s releases', () => {
  const source = read('src', 'updater.php');
  assert.equal(read('ggds', 'inc', 'updater.php'), source, 'ggds/inc/updater.php: run pnpm run build:wordpress');
  assert.equal(read('ggds-switch', 'inc', 'updater.php'), source, 'ggds-switch/inc/updater.php: run pnpm run build:wordpress');
  assert.equal(read('ggds-parts', 'inc', 'updater.php'), source, 'ggds-parts/inc/updater.php: run pnpm run build:wordpress');
  assert.match(read('ggds-parts', 'ggds-parts.php'), /^ \* Update URI: +https:\/\/github\.com\/ghana-gds\/ggds$/m);
  assert.match(read('ggds-parts', 'ggds-parts.php'), /GGDS_Updater::register\( 'plugin', plugin_basename\( __FILE__ \), 'ggds-parts'/);
  assert.match(read('ggds', 'style.css'), /^Update URI: https:\/\/github\.com\/ghana-gds\/ggds$/m);
  assert.match(read('ggds-switch', 'ggds-switch.php'), /^ \* Update URI: +https:\/\/github\.com\/ghana-gds\/ggds$/m);
  assert.match(read('ggds', 'functions.php'), /GGDS_Updater::register\( 'theme'/);
  assert.match(read('ggds-switch', 'ggds-switch.php'), /GGDS_Updater::register\( 'plugin'/);
  assert.match(source, /hash_equals\( \$expected/, 'every download is checked against SHA256SUMS');
});
