<?php
/**
 * Plugin Name:       GGDS Parts
 * Plugin URI:        https://ghana-gds.github.io/ggds/
 * Description:       The Ghana Government Design System's banner, header, footer, tab bar, breadcrumbs and "Page last reviewed" on a website that keeps its own theme or page builder, such as Bricks: as blocks and as shortcodes. Your details are in Settings > GGDS.
 * Version:           0.7.0
 * Requires at least: 6.5
 * Requires PHP:      8.1
 * Author:            Ghana Government Design System (GGDS) contributors
 * Author URI:        https://github.com/ghana-gds/ggds
 * License:           Apache-2.0
 * License URI:       https://www.apache.org/licenses/LICENSE-2.0
 * Text Domain:       ggds-parts
 * Update URI:        https://github.com/ghana-gds/ggds
 *
 * @package GGDS_Parts
 */

defined( 'ABSPATH' ) || exit;

define( 'GGDS_PARTS_FILE', __FILE__ );
define( 'GGDS_PARTS_DIR', plugin_dir_path( __FILE__ ) );

require GGDS_PARTS_DIR . 'inc/updater.php';
// New versions from GGDS's releases, checked against SHA256SUMS; patch releases install by themselves.
GGDS_Updater::register( 'plugin', plugin_basename( __FILE__ ), 'ggds-parts' );

// The parts are the GGDS theme's own code (shared/, copied by packages/wordpress/build.mjs). WordPress loads the
// theme after the plugins, so only now is it known whether it is the GGDS theme, which then has them already.
add_action(
	'after_setup_theme',
	static function () {
		define( 'GGDS_PARTS_IN_THEME', function_exists( 'ggds_banner' ) );
		if ( ! GGDS_PARTS_IN_THEME ) {
			require GGDS_PARTS_DIR . 'inc/store.php';
			require GGDS_PARTS_DIR . 'shared/settings.php';
			require GGDS_PARTS_DIR . 'shared/parts.php';
		}
		require GGDS_PARTS_DIR . 'inc/parts.php';
		if ( is_admin() ) {
			require GGDS_PARTS_DIR . 'inc/admin.php';
		}
	}
);
