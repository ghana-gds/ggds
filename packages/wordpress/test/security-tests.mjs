// 4. GGDS > Security (GGDS Switch) and what the theme does for the Volume III Implementation Standards, on their own
// fresh website: an "admin" account, a second administrator who has not logged in for months, a plugin update
// waiting, unused plugins and themes, and no two-step verification. Then:
//  - the check from WP-CLI, item by item;
//  - the screen (tests/wordpress/security.spec.ts): what it lists, the safe fixes, and their undo, with the
//    website itself checked between the steps (?author=1, the public users list, XML-RPC, the file editor);
//  - the same fixes and undo from WP-CLI, and two-step verification with Two Factor (a stand-in, test/two-factor);
//  - the theme (tests/wordpress/standards.spec.ts): "Page last reviewed", search filters, and the official social
//    media accounts in the footer.
// Run by scripts/test-wordpress.mjs, after Tidy up content (test/tidy-tests.mjs).
import assert from 'node:assert/strict';

export async function securityTests({ wp, playwright, install, url }) {
  wp('db', 'reset', '--yes');
  install('Example Standards Agency');
  wp('rewrite', 'structure', '/%postname%/');
  wp('theme', 'activate', 'ggds');
  wp('plugin', 'activate', 'ggds-switch', 'test-types');

  // Content, last saved on 3 March 2026, for "Page last reviewed".
  const create = (...args) => wp('post', 'create', '--post_status=publish', '--porcelain', ...args);
  const page = create('--post_type=page', '--post_title=Licence fees', '--post_content=<p>What each licence costs.</p>');
  const post = create('--post_title=Licence fees change in January', '--post_content=<p>The licence fees change.</p>');
  create('--post_type=service', '--post_title=Renew a licence', '--post_content=<p>How to renew your licence.</p>');
  for (const id of [page, post]) {
    wp('db', 'query', `UPDATE wp_posts SET post_modified = '2026-03-03 10:00:00', post_modified_gmt = '2026-03-03 10:00:00' WHERE ID = ${id}`);
  }
  // The institution's official social media accounts, for the footer.
  for (const [k, v] of Object.entries({ facebook: 'https://www.facebook.com/example.agency', x: 'https://x.com/exampleagency',
    whatsapp: 'https://whatsapp.com/channel/0029Example', youtube: 'http://www.youtube.com/@not-https' })) {
    wp('theme', 'mod', 'set', `ggds_social_${k}`, v);
  }
  wp('rewrite', 'flush');

  // Accounts: "admin" (from the install) logged in today; "kofi", an administrator, not since logins were first
  // recorded, 120 days ago.
  const now = Math.floor(Date.now() / 1000);
  wp('option', 'update', 'ggds_switch_logins_since', String(now - 120 * 86400));
  wp('user', 'meta', 'update', 'admin', 'ggds_switch_last_login', String(now));
  wp('user', 'create', 'kofi', 'kofi@example.gov.gh', '--role=administrator', '--display_name=Kofi Mensah', '--user_pass=kofi-password-not-secret');
  // What WordPress would know after checking for updates: a newer Hello Dolly, nothing else (so the test needs no
  // network, and gives the same answer every time).
  wp('eval', `
    $plugins = (object) array( 'last_checked' => time(), 'checked' => array(), 'response' => array( 'hello.php' => (object) array( 'slug' => 'hello-dolly', 'plugin' => 'hello.php', 'new_version' => '9.9' ) ) );
    set_site_transient( 'update_plugins', $plugins );
    set_site_transient( 'update_themes', (object) array( 'last_checked' => time(), 'checked' => array(), 'response' => array() ) );
    $v = get_bloginfo( 'version' );
    set_site_transient( 'update_core', (object) array( 'last_checked' => time(), 'version_checked' => $v, 'updates' => array( (object) array( 'response' => 'latest', 'current' => $v, 'version' => $v, 'locale' => get_locale(), 'php_version' => '7.2.24', 'mysql_version' => '5.5.5', 'packages' => (object) array() ) ) ) );
  `);

  const report = () => Object.fromEntries(JSON.parse(wp('ggds-switch', 'security', '--format=json')).items.map((i) => [i.id, i]));
  const get = async (path, init = {}) => {
    try { return await fetch(new URL(path, url), { redirect: 'manual', ...init }); } catch { return fetch(new URL(path, url), { redirect: 'manual', ...init }); }
  };
  const xmlrpc = () => get('/xmlrpc.php', { method: 'POST', headers: { 'content-type': 'text/xml' },
    body: '<?xml version="1.0"?><methodCall><methodName>demo.sayHello</methodName><params></params></methodCall>' });
  const open = async (when) => {
    assert.equal((await get('/?author=1')).status, 301, `?author=1 leads to the author's page ${when}`);
    assert.match((await get('/?author=1')).headers.get('location') ?? '', /\/author\/admin\/$/);
    assert.equal((await get('/wp-json/wp/v2/users')).status, 200, `the public users list answers ${when}`);
    const hello = await xmlrpc();
    assert.equal(hello.status, 200, `XML-RPC answers ${when}`);
    assert.match(await hello.text(), /Hello!/);
    assert.equal(wp('eval', 'echo defined( "DISALLOW_FILE_EDIT" ) ? "off" : "on";'), 'on', `the file editor is on ${when}`);
  };
  const closed = async (when) => {
    assert.equal((await get('/?author=1')).status, 404, `?author=1 is "page not found" ${when}`);
    assert.equal((await get('/wp-json/wp/v2/users')).status, 404, `the public users list is closed ${when}`);
    assert.equal((await get('/author/admin/')).status, 200, 'author pages found by their address still work');
    assert.equal((await xmlrpc()).status, 403, `XML-RPC is refused ${when}`);
    assert.equal(wp('eval', 'echo defined( "DISALLOW_FILE_EDIT" ) && DISALLOW_FILE_EDIT ? "off" : "on";'), 'off', `the file editor is off ${when}`);
  };

  // The check, from WP-CLI.
  let r = report();
  assert.equal(r.xmlrpc.status, 'warn');
  assert.equal(r.xmlrpc.fixable, true);
  assert.equal(r.file_edit.status, 'fail');
  assert.equal(r.file_edit.fixable, true);
  assert.equal(r.default_accounts.status, 'fail');
  assert.deepEqual(r.default_accounts.list, ['admin']);
  assert.equal(r.admins.status, 'pass');
  assert.deepEqual(r.admins.list, ['admin', 'kofi (Kofi Mensah)']);
  assert.equal(r.inactive_admins.status, 'warn');
  assert.equal(r.inactive_admins.list.length, 1);
  assert.match(r.inactive_admins.list[0], /^kofi \(Kofi Mensah\): has not logged in since \d+ \w+ \d{4}$/);
  assert.equal(r.two_step.status, 'fail');
  assert.equal(r.two_step.todo, 'Administrators must use two-step verification (Volume III B2.1, F2.4). Install the Two Factor plugin from WordPress.org and turn it on for every administrator');
  assert.equal(r.updates.status, 'fail');
  assert.ok(r.updates.list.some((l) => /^Hello Dolly [\d.]+: update to 9\.9$/.test(l)), r.updates.list.join('; '));
  assert.equal(r.wordpress.status, 'pass');
  assert.equal(r.php.status, 'pass');
  assert.equal(r.unused.status, 'warn');
  for (const name of [/^Akismet/, /^Hello Dolly/, /^Two Factor \(test stand-in\)/, /^GGDS Parts [\d.]+ \(plugin\)$/, /^Twenty .*\(theme\)$/]) {
    assert.ok(r.unused.list.some((l) => name.test(l)), `${name} is listed as not in use`);
  }
  assert.ok(!r.unused.list.some((l) => /^GGDS (?!Parts )/.test(l)), 'the plugin and theme in use are not listed');
  assert.equal(r.debug.status, 'pass');
  assert.equal(r.enumeration.status, 'warn');
  assert.ok(r.enumeration.list.some((l) => l.includes('/wp-json/wp/v2/users')), 'the public users list is open');
  assert.equal(r.logging.status, 'warn');
  for (const item of Object.values(r)) assert.match(item.clause, /^[BF]\d\.\d+(, [BF]\d\.\d+)*$/, `${item.id} names its Volume III clause`);
  assert.match(wp('ggds-switch', 'security'), /\d+ to fix, \d+ to check, \d+ passed\.\nMake the fixes that are safe with: wp ggds-switch security --fix/);

  // The software record.
  const csv = wp('ggds-switch', 'security', '--software').split('\n');
  assert.equal(csv[0], 'Component,Type,Version,"In use","Update available"');
  assert.match(csv[1], /^WordPress,core,[\d.]+,yes,none$/);
  assert.match(csv[2], /^PHP,server,8\.\d+\.\d+,yes,$/);
  assert.ok(csv.includes(`GGDS,theme,${JSON.parse(wp('theme', 'get', 'ggds', '--format=json')).version},yes,none`), csv.join('\n'));
  assert.ok(csv.some((l) => /^"?Hello Dolly"?,plugin,[\d.]+,no,9\.9$/.test(l)), 'Hello Dolly, with its update');

  // The screen, then the website between its steps.
  await open('before the fixes');
  let status = playwright('security.spec.ts', '--workers=1', '--grep', '@look');
  if (status === 0) status = playwright('security.spec.ts', '--project=desktop', '--grep', '@fix');
  if (status !== 0) return status;
  await closed('after "Fix what can be fixed safely"');
  r = report();
  for (const id of ['xmlrpc', 'file_edit', 'enumeration']) {
    assert.equal(r[id].status, 'pass', `${id} passes after the fixes`);
    assert.equal(r[id].fixable, false);
  }
  // Nothing was deactivated or deleted.
  assert.equal(wp('plugin', 'list', '--status=inactive', '--field=name').split('\n').sort().join(','), 'akismet,fake-builder,ggds-parts,hello,two-factor');
  assert.match(wp('user', 'list', '--field=user_login'), /admin[\s\S]*kofi|kofi[\s\S]*admin/);

  status = playwright('security.spec.ts', '--project=desktop', '--grep', '@undo');
  if (status !== 0) return status;
  await open('after undo');

  // The same from WP-CLI.
  const fixed = wp('ggds-switch', 'security', '--fix');
  assert.match(fixed, /Done: XML-RPC is turned off, the file editor is turned off, and usernames are hidden\. Undo with: wp ggds-switch security --undo=\w+/);
  await closed('after --fix');
  assert.match(wp('ggds-switch', 'security', '--fix'), /There is nothing GGDS Switch can fix safely/);
  assert.match(wp('ggds-switch', 'security', '--undo'), /Undone: XML-RPC, the file editor, and the ways to find usernames are back as before\./);
  await open('after --undo');
  assert.equal(report().file_edit.status, 'fail', 'the file editor is reported on again after undo');

  // Two-step verification, with Two Factor active: who has not turned it on, then everyone has.
  wp('plugin', 'activate', 'two-factor');
  r = report();
  assert.equal(r.two_step.status, 'fail');
  assert.deepEqual(r.two_step.list, ['admin', 'kofi (Kofi Mensah)']);
  wp('user', 'meta', 'update', 'admin', '_two_factor_enabled_providers', '["Two_Factor_Totp"]', '--format=json');
  r = report();
  assert.deepEqual(r.two_step.list, ['kofi (Kofi Mensah)']);
  wp('user', 'meta', 'update', 'kofi', '_two_factor_enabled_providers', '["Two_Factor_Email"]', '--format=json');
  assert.equal(report().two_step.status, 'pass');
  // Logging in is recorded.
  assert.ok(Number(wp('user', 'meta', 'get', 'admin', 'ggds_switch_last_login')) >= now, 'logging in is recorded');
  console.log('wordpress: GGDS > Security checked the website, its safe fixes closed what they should and undo opened it again');

  // The theme: page meta, search filters and the footer's social media accounts.
  status = playwright('standards.spec.ts');
  if (status !== 0) return status;
  console.log('wordpress: pages say when they were last reviewed, search can be filtered, and the footer links official accounts');
  return 0;
}
