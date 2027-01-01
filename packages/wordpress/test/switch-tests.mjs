// 2b. GGDS Switch on the websites it once got wrong (issues #41 and #43 to #49), from WP-CLI, after the switch tests
// have undone their switch. Each case is the one from its issue:
//  - a switch that PHP's time limit stops, carried on and undone; one that GGDS Switch 0.6.2 left half done; a page
//    that always crashes; and steps in the browser (tests/wordpress/switch.spec.ts, @steps);
//  - what the cleaner keeps or notes: embedded files, buttons, menus, charts, titles of accordions, block content;
//  - pages that are empty here but not for visitors; two-step verification that nobody turned on; a copy of the
//    plugin without its theme.
// Run by scripts/test-wordpress.mjs.
import assert from 'node:assert/strict';

export function switchIssueTests({ wp, docker, playwright }) {
  const json = (php) => JSON.parse(wp('eval', php));
  const clean = (content) => json(`$n = array(); $c = ggds_switch_clean( ${php(content)}, $n ); echo wp_json_encode( array( 'html' => $c, 'notes' => array_values( $n ) ) );`);
  const html = (content) => clean(content).html.replace(/\s*\n\s*/g, '');

  // #43: nothing that means something goes without a note.
  let r = clean('<p>Annual report</p><object data="/wp-content/uploads/report.pdf" type="application/pdf"></object><button class="accordion">Who can apply?</button><div>Anyone.</div>');
  assert.match(r.html, /<p><a href="\/wp-content\/uploads\/report\.pdf">report\.pdf<\/a><\/p>/);
  assert.match(r.html, /<h2>Who can apply\?<\/h2>\s*<p>Anyone\.<\/p>/);
  assert.equal(r.notes.length, 2, r.notes.join('; '));
  assert.match(html('<p>Tariffs</p><embed src="https://example.gov.gh/tariffs.pdf">'), /<a href="https:\/\/example\.gov\.gh\/tariffs\.pdf">tariffs\.pdf<\/a>/);
  assert.equal(html('<object data="files/a.pdf"><embed src="files/a.pdf"></object>'), '<p><a href="files/a.pdf">a.pdf</a></p>', 'one link, not two');
  assert.equal(html('<object data="/a.pdf"><p>Download <a href="/a.pdf">the report</a>.</p></object>'), '<p>Download <a href="/a.pdf">the report</a>.</p>');
  assert.equal(html('<p><a href="fees/a.html">A</a> <a href="#b">B</a> <a href="mailto:info@example.gov.gh">C</a> <a href="javascript:x()">D</a></p>'), '<p><a href="fees/a.html">A</a> <a href="#b">B</a> <a href="mailto:info@example.gov.gh">C</a> D</p>', 'links keep their address');
  r = clean('<object data="javascript:alert(1)"></object><embed src="data:text/html,x">');
  assert.equal(r.html, '');
  assert.equal(r.notes.length, 1);
  r = clean('<nav><ul><li><a href="#fees">Fees</a></li><li><a href="/forms/">Forms</a></li></ul></nav><h2 id="fees">Fees</h2>');
  assert.match(r.html, /<a href="#fees">Fees<\/a>[\s\S]*<a href="\/forms\/">Forms<\/a>/);
  assert.match(r.notes.join(), /menu inside the page/);
  r = clean('<p>Chart:</p><svg aria-label="Subscribers 2026"><text>45 million subscribers</text></svg><canvas aria-label="Mobile data growth"></canvas>');
  assert.match(r.notes.join(), /“Subscribers 2026”/);
  assert.match(r.notes.join(), /“Mobile data growth”/);
  assert.deepEqual(clean('<p><svg aria-hidden="true"><title>Phone</title></svg>Call us</p>'), { html: '<p>Call us</p>', notes: [] }, 'decoration is not noted');
  assert.match(html('<p><a href="https://x.com/example"><svg><title>X</title></svg></a></p>'), /<a href="https:\/\/x\.com\/example">X<\/a>/, 'an icon that is a link\'s only name');
  assert.equal(html('<h3><button aria-expanded="false">When?</button></h3><p>Today.</p>'), '<h2>When?</h2><p>Today.</p>');
  assert.equal(html('<input type="checkbox" id="q1"><label for="q1">How much?</label><div>GH₵ 10.</div>'), '<h2>How much?</h2><p>GH₵ 10.</p>');
  assert.match(html('<select><option value="">Go to</option><option value="/fees/">Fees</option></select>'), /<li><a href="\/fees\/">Fees<\/a><\/li>/);
  r = clean('<form><label>Email</label><input name="e"><button>Send</button></form><p>After</p>');
  assert.equal(r.html, '<p>After</p>');
  assert.equal(r.notes.length, 1, 'a form has one note, not one for each field');

  // #46: titles of a removed builder's accordions, tabs and toggles.
  for (const [what, content, want] of [
    ['WPBakery accordion', '[vc_tta_accordion][vc_tta_section title="How do I register a SIM?" tab_id="a"][vc_column_text]Visit any operator.[/vc_column_text][/vc_tta_section][vc_tta_section title="Is it free?"][vc_column_text]Yes.[/vc_column_text][/vc_tta_section][/vc_tta_accordion]', '<h2>How do I register a SIM?</h2><p>Visit any operator.</p><h2>Is it free?</h2><p>Yes.</p>'],
    ['a titled accordion', '[vc_tta_accordion title="Questions"][vc_tta_section title="Is it `{`really`}` free?"]Yes.[/vc_tta_section][/vc_tta_accordion]', '<h2>Questions</h2><h3>Is it [really] free?</h3><p>Yes.</p>'],
    ['Divi toggle', '[et_pb_toggle title="Who can apply?"]Any registered company.[/et_pb_toggle]', '<h2>Who can apply?</h2><p>Any registered company.</p>'],
    ['Divi tab', '[et_pb_tabs][et_pb_tab title="Fees"]See the fees.[/et_pb_tab][/et_pb_tabs]', '<h2>Fees</h2><p>See the fees.</p>'],
    ['Avada toggle', '[fusion_toggle title="How long?"]Ten working days.[/fusion_toggle]', '<h2>How long?</h2><p>Ten working days.</p>'],
    ['Shortcodes Ultimate', '[su_spoiler title="Where?"]Airport City.[/su_spoiler]', '<h2>Where?</h2><p>Airport City.</p>'],
  ]) {
    assert.equal(html(content), want, what);
    assert.match(clean(content).notes.join(), /titles of accordions/, what);
  }
  assert.deepEqual(clean('[vc_custom_heading text="Questions"]'), { html: '<h2>Questions</h2>', notes: [] });

  // #44: block content, cleaned as thoroughly, with its blocks still whole.
  const block = (name, inner, attrs = '') => `<!-- wp:${name} ${attrs}${attrs ? ' ' : ''}-->\n${inner}\n<!-- /wp:${name} -->`;
  assert.equal(clean(`${block('paragraph', `<p><span style='color:red'>Notice</span> <font color="blue">text</font></p>`)}\n\n${block('heading', '<h4 class="wp-block-heading">Sub</h4>', '{"level":4}')}`).html,
    `${block('paragraph', '<p>Notice text</p>')}\n\n${block('heading', '<h2 class="wp-block-heading">Sub</h2>')}`);
  assert.equal(clean(block('paragraph', '<center>Centred</center>')).html, block('paragraph', '<p>Centred</p>'));
  assert.equal(clean(block('paragraph', `<p onclick='x()'>a <span lang="tw">Akwaaba <span style="color:red">b</span></span> c</p>`)).html, block('paragraph', '<p>a <span lang="tw">Akwaaba b</span> c</p>'));
  const group = `<!-- wp:group -->\n<div class="wp-block-group" style='padding:1px'>${block('heading', '<h1>One</h1>', '{"level":1}')}\n\n${block('heading', '<h5>Two</h5>', '{"level":5}')}</div>\n<!-- /wp:group -->\n\n<!-- wp:kadence/x -->\n<div><h3>Three</h3></div>\n<!-- /wp:kadence/x -->`;
  const ordered = clean(group).html;
  assert.deepEqual([...ordered.matchAll(/<h(\d)[^>]*>(\w+)/g)].map((m) => m[1] + m[2]), ['2One', '4Two', '3Three'], 'headings in order across the whole page');
  assert.match(ordered, /wp:heading \{"level":4\} -->\n<h4>Two/);
  assert.match(ordered, /<div class="wp-block-group" ?>/);
  const plain = `${block('image', '<figure class="wp-block-image"><img src="/a.png" alt="A &amp; B"/></figure>')}\n\n${block('table', '<figure class="wp-block-table"><table><tbody><tr><td>1&nbsp;000</td></tr></tbody></table></figure>')}`;
  assert.equal(clean(plain).html, plain, 'plain blocks do not change by a byte');

  // #41: pages made with a removed builder, so cleaning changes them; then a real PHP time limit part-way.
  const page = (title, content) => wp('post', 'create', '--post_type=page', '--post_status=publish', `--post_title=${title}`, `--post_content=${content}`, '--porcelain');
  const ids = [1, 2, 3, 4, 5].map((i) => page(`Step ${i}`, `[vc_tta_section title="Question ${i}"]Answer ${i}[/vc_tta_section]`));
  // (WordPress itself notes the time and the sidebars in a theme's settings when it is switched away from.)
  // (And its dashboard, where signing in leads, may make an empty auto-draft for "Quick Draft".)
  const state = () => json(`global $wpdb; echo wp_json_encode( array(
    'theme' => get_option( 'stylesheet' ), 'mods' => array_diff_key( (array) get_option( 'theme_mods_ggds' ), array( 'sidebars_widgets' => 1 ) ), 'done' => ggds_switch_done(), 'unfinished' => ggds_switch_unfinished(),
    'posts' => $wpdb->get_results( "SELECT ID, post_content, post_status FROM {$wpdb->posts} WHERE post_type IN ('page','post') AND post_status <> 'auto-draft' ORDER BY ID" ),
    'meta' => $wpdb->get_results( "SELECT post_id, meta_key, meta_value FROM {$wpdb->postmeta} WHERE meta_key NOT IN ('_edit_lock','_edit_last') ORDER BY post_id, meta_key" ) ) );`);
  const run = '$s = ggds_switch_scan(); $r = ggds_switch_run( $s["details"], $s["menus"]';
  const stopAfter = (n) => { // the time limit is set as the nth of these pages is saved, and PHP spends it
    const out = wp('eval', `
      $n = 0;
      add_action( 'post_updated', static function ( $id ) use ( &$n ) { if ( str_starts_with( get_the_title( $id ), 'Step' ) && ++$n === ${n} ) { ini_set( 'display_errors', '0' ); set_time_limit( 1 ); while ( true ) { md5( 'x' ); } } } );
      ${run} ); echo 'FINISHED';`, { fails: true });
    assert.doesNotMatch(out, /FINISHED/, 'PHP\'s time limit stopped it');
  };
  const before = state();
  assert.equal(before.unfinished, false);

  stopAfter(3);
  let now = state();
  assert.deepEqual([now.theme, now.done, now.unfinished], [before.theme, false, true], 'stopped: not switched, and it knows');
  assert.equal(now.posts.filter((p) => ids.includes(p.ID) && !p.post_content.includes('[vc_')).length, 3);
  wp('ggds-switch', 'undo');
  assert.deepEqual(state(), before, 'undo after a stop puts every page back');

  stopAfter(2);
  stopAfter(2);
  wp('ggds-switch', 'run');
  now = state();
  assert.deepEqual([now.theme, now.done, now.unfinished], ['ggds', true, false], 'run again, it carries on to the end');
  assert.ok(now.posts.every((p) => !p.post_content.includes('[vc_')), 'every page is clean');
  const report = json('echo wp_json_encode( get_option( GGDS_SWITCH_REPORT ) );');
  for (const id of ids) assert.match(report.cleaned[id].join(), /titles of accordions/, 'notes from before the stop are kept');
  assert.equal(now.posts.filter((p) => p.post_status === 'draft').length, before.posts.filter((p) => p.post_status === 'draft').length + 1, 'one "Old homepage"');
  wp('ggds-switch', 'undo');
  assert.deepEqual(state(), before, 'undo after carrying on puts every page back');

  // A page that stops PHP every time: left as it was, and said so, after three tries.
  const crash = `add_filter( 'wp_insert_post_data', static function ( $data, $post ) { if ( ${ids[2]} === (int) $post['ID'] ) { exit( 1 ); } return $data; }, 10, 2 );`;
  for (let i = 0; i < 3; i++) assert.doesNotMatch(wp('eval', `${crash} ${run} ); echo 'FINISHED';`, { fails: true }), /FINISHED/);
  assert.match(wp('eval', `${crash} ${run} ); echo is_wp_error( $r ) ? 'error' : implode( $r['skipped'][ ${ids[2]} ] );`), /three times, so it was left as it was/);
  assert.equal(wp('post', 'get', ids[2], '--field=post_content'), before.posts.find((p) => p.ID === ids[2]).post_content);
  wp('ggds-switch', 'undo');
  assert.deepEqual(state(), before, 'undo after a page that crashes');

  // Half switched by 0.6.2: originals kept with the pages, and no undo record.
  const half = `foreach ( array( ${ids[0]}, ${ids[1]} ) as $id ) { update_post_meta( $id, '_ggds_switch_before', wp_slash( get_post_field( 'post_content', $id ) ) ); update_post_meta( $id, '_ggds_switch_meta', array() ); wp_update_post( array( 'ID' => $id, 'post_content' => '<p>Answer</p>' ) ); }`;
  wp('eval', half);
  assert.equal(state().unfinished, true);
  wp('ggds-switch', 'undo');
  assert.deepEqual(state(), before, 'undo of a switch 0.6.2 left half done');
  wp('eval', half);
  wp('ggds-switch', 'run');
  wp('ggds-switch', 'undo');
  assert.deepEqual(state(), before, 'and of one carried on from it');

  // In the browser: one page a step, each pressing "Carry on" for the next; and stopped, by hand.
  docker('exec', '-T', 'wordpress', 'sh', '-c', `mkdir -p wp-content/mu-plugins && echo '<?php add_filter( "ggds_switch_step_seconds", fn() => 1 ); add_action( "post_updated", function ( $id ) { if ( str_starts_with( get_the_title( $id ), "Step" ) ) { usleep( 1100000 ); } } );' > wp-content/mu-plugins/slow.php`);
  const status = playwright('switch.spec.ts', '--project=desktop', '--grep', '@steps');
  docker('exec', '-T', 'wordpress', 'rm', 'wp-content/mu-plugins/slow.php');
  if (status !== 0) return status;
  assert.deepEqual(state(), before, 'undo in the browser, after steps');

  // #48: empty here, but perhaps not for visitors: a person decides. An empty post is still suggested.
  const contact = page('Find our offices', '');
  const empty = page('Licence register', '');
  const post = wp('post', 'create', '--post_status=publish', '--post_title=Empty notice', '--porcelain');
  wp('post', 'meta', 'update', contact, '_wp_page_template', 'page-contact.php');
  const tidy = Object.fromEntries(JSON.parse(wp('ggds-switch', 'tidy', 'scan', '--format=json')).items.map((i) => [i.key, i]));
  for (const id of [contact, empty]) assert.deepEqual([tidy[`post:${id}`].group, tidy[`post:${id}`].suggested], ['check', 'leave']);
  assert.match(tidy[`post:${contact}`].notes.join(), /page template “page-contact\.php”/);
  assert.deepEqual([tidy[`post:${post}`].group, tidy[`post:${post}`].suggested], ['fix', 'unpublish']);
  wp('post', 'delete', contact, empty, post, '--force');

  // #45: a security plugin that is active is not two-step verification that is on.
  const twoStep = (folder, more = '') => json(`add_filter( 'option_active_plugins', fn( $p ) => array_merge( $p, array( '${folder}/${folder}.php' ) ) ); ${more} echo wp_json_encode( array_values( array_filter( ggds_security_report()['items'] ?? ggds_security_report(), fn( $i ) => 'two_step' === $i['id'] ) )[0] );`);
  for (const f of ['wordfence', 'all-in-one-wp-security-and-firewall', 'better-wp-security', 'wp-simple-firewall']) {
    const item = twoStep(f);
    assert.equal(item.status, 'warn', f);
    assert.deepEqual(item.list, ['admin'], f);
  }
  assert.equal(twoStep('wp-2fa').status, 'fail');
  assert.equal(twoStep('wp-2fa', 'update_user_meta( 1, "wp_2fa_enabled_methods", "totp" );').status, 'pass');
  wp('user', 'meta', 'delete', '1', 'wp_2fa_enabled_methods');
  const wordfence = (uses) => `eval( 'namespace WordfenceLS; class Controller_Users { static function shared() { return new self; } function has_2fa_active( $u ) { return ${uses}; } }' );`;
  assert.equal(twoStep('wordfence', wordfence('true')).status, 'pass');
  assert.equal(twoStep('wordfence', wordfence('false')).status, 'fail');

  // #49: the source folder says what is missing; the built plugin has it all.
  assert.deepEqual(json('echo wp_json_encode( array( ggds_switch_missing(), ggds_switch_missing( "/nowhere/" ) ) );'), [[], ['theme/ggds/style.css', 'placeholders.json']]);
  console.log('wordpress: GGDS Switch carries on or undoes after a stop, keeps or notes what pages mean, and does not guess');
  return 0;
}

/** A string, as PHP source. */
function php(s) { return `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`; }
