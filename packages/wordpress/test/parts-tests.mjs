// GGDS Parts, the plugin for a website that keeps its own theme or page builder, in a real WordPress:
//   @settings  Settings > GGDS, filled in by hand in the browser;
//   @builder   the shortcodes in a stand-in for a page builder that is a theme, such as Bricks (builder-theme/);
//   @blocks    the blocks in WordPress's own block theme, in its templates and in the editor;
//   @ggds      the same website moved to the GGDS theme: its details come with it, and no part shows twice.
// Run by scripts/test-wordpress.mjs (all of it, or --parts).
import assert from 'node:assert/strict';

export function partsTests({ wp, playwright, install }) {
  wp('db', 'reset', '--yes');
  install('Example Agency');
  wp('rewrite', 'structure', '/%postname%/');
  wp('theme', 'activate', 'builder-theme');
  wp('plugin', 'activate', 'ggds-parts');
  const page = (title, content, parent = 0) => wp('post', 'create', '--post_type=page', '--post_status=publish', `--post_title=${title}`, `--post_content=${content}`, `--post_parent=${parent}`, '--porcelain');
  const services = page('Services', '<p>Everything you can do with us.</p>');
  const apply = page('Apply for a licence', '<p>Who needs a licence. [ggds_icon name="search"] <a href="/fees/">See the fees</a></p>', services);
  const news = page('News', '');
  const about = page('About us', '<p>What we do.</p>');
  const contact = page('Contact us', '<p>Call us.</p>');
  const accessibility = page('Accessibility', '<p>How accessible this website is.</p>');
  // Changed long ago, unlike the news: "Page last reviewed" must be this page's day.
  wp('eval', `global $wpdb; $wpdb->update( $wpdb->posts, array( 'post_modified' => '2026-03-03 09:00:00', 'post_modified_gmt' => '2026-03-03 09:00:00' ), array( 'ID' => ${apply} ) ); clean_post_cache( ${apply} );`);
  wp('post', 'create', '--post_status=publish', '--post_title=Example notice', '--post_content=<p>What changed.</p>');
  const menu = (name, location, items) => {
    wp('menu', 'create', name);
    const ids = {};
    for (const [title, id, parent] of items) ids[title] = wp('menu', 'item', 'add-post', name, String(id), `--title=${title}`, '--porcelain', ...(parent ? [`--parent-id=${ids[parent]}`] : []));
    wp('menu', 'location', 'assign', name, location);
  };
  menu('The theme\'s own', 'primary', [['Not GGDS', about]]);
  menu('Sections', 'ggds-primary', [['Services', services], ['News', news], ['About us', about]]);
  menu('Footer', 'ggds-footer', [['Services', services], ['Apply for a licence', apply, 'Services']]);
  menu('Links', 'ggds-legal', [['Accessibility', accessibility], ['Contact us', contact]]);
  wp('rewrite', 'flush');
  wp('media', 'import', '/var/www/html/wp-admin/images/wordpress-logo.png', '--title=Example logo');
  // Set with the GGDS theme, and not asked for in Settings > GGDS: saving there must keep it.
  wp('eval', `update_option( 'theme_mods_ggds', array( 'ggds_hero_title' => 'Kept' ) );`);

  let status = playwright('parts.spec.ts', '--project=desktop', '--grep', '@settings');
  if (status === 0) {
    const set = JSON.parse(wp('option', 'get', 'theme_mods_ggds', '--format=json'));
    assert.deepEqual([set.ggds_short_name, set.ggds_theme, set.ggds_root, set.ggds_hero_title, set.ggds_social_x, set.ggds_social_facebook], ['EA', 'nca', '10', 'Kept', 'https://x.com/example', '']);
    status = playwright('parts.spec.ts', '--grep', '@builder');
  }
  if (status !== 0) return status;

  // A block theme: the parts in its header and footer templates, and in a page.
  wp('theme', 'activate', 'twentytwentyfive');
  wp('option', 'patch', 'update', 'theme_mods_ggds', 'ggds_root', '16');
  for (const [name, location] of [['Sections', 'ggds-primary'], ['Footer', 'ggds-footer'], ['Links', 'ggds-legal']]) wp('menu', 'location', 'assign', name, location);
  const template = (slug, content) => wp('eval', `$id = wp_insert_post( array( 'post_type' => 'wp_template_part', 'post_name' => '${slug}', 'post_title' => '${slug}', 'post_status' => 'publish', 'post_content' => '${content}' ) );
    wp_set_object_terms( $id, 'twentytwentyfive', 'wp_theme' ); wp_set_object_terms( $id, '${slug}', 'wp_template_part_area' );`);
  template('header', '<!-- wp:ggds/banner /--><!-- wp:ggds/header /-->');
  template('footer', '<!-- wp:ggds/footer /--><!-- wp:ggds/tab-bar /-->');
  const blocks = '<!-- wp:ggds/breadcrumbs /-->\n\n<!-- wp:paragraph -->\n<p>With blocks.</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:ggds/reviewed {"lock":{"move":true,"remove":false}} /-->';
  const made = page('Made with blocks', blocks, services);
  status = playwright('parts.spec.ts', '--grep', '@blocks');
  if (status !== 0) return status;

  // GGDS Switch takes the parts out of a page it cleans (the GGDS theme shows them), and proposes the details set here.
  wp('plugin', 'activate', 'ggds-switch');
  const json = (php) => JSON.parse(wp('eval', php));
  assert.equal(json(`$n = array(); echo wp_json_encode( ggds_switch_clean( get_post( ${made} )->post_content, $n ) );`), '<!-- wp:paragraph -->\n<p>With blocks.</p>\n<!-- /wp:paragraph -->\n\n');
  assert.equal(json(`$n = array(); echo wp_json_encode( trim( ggds_switch_clean( '[ggds_header]<p>Text</p>[ggds_footer]', $n ) ) );`), '<p>Text</p>');
  const details = json('echo wp_json_encode( ggds_switch_propose_details() );');
  assert.deepEqual([details.short_name, details.official_host, details.phone], ['EA', 'example.gov.gh', '030 000 0000']);
  wp('plugin', 'deactivate', 'ggds-switch');

  // The GGDS theme, with the plugin still on and its blocks still in the page.
  wp('theme', 'activate', 'ggds');
  return playwright('parts.spec.ts', '--grep', '@ggds');
}
