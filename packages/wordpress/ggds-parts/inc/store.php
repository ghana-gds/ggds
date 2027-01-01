<?php
/**
 * Where GGDS Parts keeps what its parts show, on a website whose theme is not GGDS's (the theme has its own
 * inc/store.php).
 *
 * The details are kept where the GGDS theme keeps them: in the option theme_mods_ggds, which WordPress saves for a
 * theme whether it is active or not. So there is one copy. A website that leaves the GGDS theme for another keeps its
 * details, and one that moves to the GGDS theme later, by hand or with GGDS Switch, has them there already.
 *
 * @package GGDS_Parts
 */

defined( 'ABSPATH' ) || exit;

const GGDS_PARTS_OPTION = 'theme_mods_ggds';

// Moving to the GGDS theme: the menus chosen for GGDS's places go with the details. Places that already have a menu
// there, such as those GGDS Switch has just chosen, keep it.
add_action(
	'switch_theme',
	static function ( string $name, WP_Theme $theme, WP_Theme $old ) {
		if ( 'ggds' !== $theme->get_stylesheet() ) {
			return;
		}
		// From the theme it leaves, by name: to WordPress, the GGDS theme is already the active one here.
		$had   = ( (array) get_option( 'theme_mods_' . $old->get_stylesheet(), array() ) )['nav_menu_locations'] ?? array();
		$set   = (array) get_option( GGDS_PARTS_OPTION, array() );
		$menus = array();
		foreach ( array( 'primary', 'footer', 'legal' ) as $place ) {
			$menus[ $place ] = (int) ( $had[ 'ggds-' . $place ] ?? 0 );
		}
		$menus = array_filter( $menus );
		if ( $menus ) {
			$set['nav_menu_locations'] = array_filter( (array) ( $set['nav_menu_locations'] ?? array() ) ) + $menus;
			update_option( GGDS_PARTS_OPTION, $set );
			// WordPress would otherwise guess, on the next page load, which menu goes where.
			delete_option( 'theme_switch_menu_locations' );
		}
	},
	10,
	3
);

/** The folder with assets/. */
function ggds_dir(): string {
	return untrailingslashit( GGDS_PARTS_DIR );
}

/** A setting, by its full name (ggds_short_name, custom_logo). Without a logo of its own, the website's. */
function ggds_stored( string $name, $default = '' ) {
	$set = (array) get_option( GGDS_PARTS_OPTION, array() );
	if ( 'custom_logo' === $name && empty( $set[ $name ] ) ) {
		return get_theme_mod( 'custom_logo' ) ?: get_option( 'site_logo', $default );
	}
	return $set[ $name ] ?? $default;
}

/** The menu chosen for a place: in this theme's menu locations, or the one the GGDS theme had. */
function ggds_menu_id( string $location ): int {
	$here  = (int) ( get_nav_menu_locations()[ 'ggds-' . $location ] ?? 0 );
	$there = ( (array) get_option( GGDS_PARTS_OPTION, array() ) )['nav_menu_locations'] ?? array();
	return $here ?: (int) ( is_array( $there ) ? $there[ $location ] ?? 0 : 0 );
}
