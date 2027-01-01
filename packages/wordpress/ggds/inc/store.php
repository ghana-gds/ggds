<?php
/**
 * Where the GGDS theme keeps what its parts show: its own settings, menus and files. The GGDS Parts plugin carries
 * copies of inc/settings.php and inc/parts.php, with its own store.php, for websites with another theme.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;

/** The folder with assets/. */
function ggds_dir(): string {
	return get_template_directory();
}

/** A setting, by its full name (ggds_short_name, custom_logo). */
function ggds_stored( string $name, $default = '' ) {
	return get_theme_mod( $name, $default );
}

/** The menu chosen for a place (primary, tasks, footer or legal), or 0. */
function ggds_menu_id( string $location ): int {
	return (int) ( get_nav_menu_locations()[ $location ] ?? 0 );
}
