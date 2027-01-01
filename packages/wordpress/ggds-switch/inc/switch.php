<?php
/**
 * The switch, and its undo.
 *
 * The switch installs the GGDS theme (the copy inside this plugin), carries the logo, menus and the institution's
 * details over, cleans every page and post (see clean.php), keeps the old homepage layout as a draft, and
 * activates GGDS. Every page it changes keeps its original content and page-builder settings, so undo puts the
 * website back exactly as it was, old theme included.
 *
 * It can stop at any moment (a slow server, a time limit, a page that crashes its page builder) and lose nothing:
 * - the undo record is written before the first page is touched, and each page's original before that page changes;
 * - undo reads the pages to put back from those originals, never from a list that is only complete at the end;
 * - running it again carries on where it stopped, and never saves over an original;
 * - the theme changes last, once every page is done.
 *
 * @package GGDS_Switch
 */

defined( 'ABSPATH' ) || exit;

const GGDS_SWITCH_BACKUP = 'ggds_switch_backup';
const GGDS_SWITCH_REPORT = 'ggds_switch_report';

/** Where a page's original content is kept until undo. Its presence means: the switch has started on this page. */
const GGDS_SWITCH_BEFORE = '_ggds_switch_before';

/** Whether this website has been switched, all of it (and can be undone). */
function ggds_switch_done(): bool {
	$backup = get_option( GGDS_SWITCH_BACKUP );
	return is_array( $backup ) && empty( $backup['unfinished'] );
}

/** IDs of every post whose original is kept: the posts undo puts back. */
function ggds_switch_kept_ids(): array {
	global $wpdb;
	return array_map( 'intval', $wpdb->get_col( $wpdb->prepare( "SELECT DISTINCT post_id FROM {$wpdb->postmeta} WHERE meta_key = %s ORDER BY post_id", GGDS_SWITCH_BEFORE ) ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
}

/**
 * Whether a switch started and did not finish. Also true for one that GGDS Switch 0.6.2 or earlier left half done:
 * those wrote no undo record, but each page's original is there.
 */
function ggds_switch_unfinished(): bool {
	$backup = get_option( GGDS_SWITCH_BACKUP );
	return is_array( $backup ) ? ! empty( $backup['unfinished'] ) : (bool) ggds_switch_kept_ids();
}

/** How far an unfinished switch is: [ posts looked at, posts in all ]. */
function ggds_switch_progress(): array {
	$at    = get_option( GGDS_SWITCH_BACKUP )['unfinished'] ?? array();
	$ids   = ggds_switch_post_ids();
	$after = (int) ( $at['after'] ?? 0 );
	return array( count( array_filter( $ids, static fn( $id ) => (int) $id <= $after ) ), count( $ids ) );
}

/** What this copy of GGDS Switch is missing: the source folder has no theme and no list of phrases, the release zip has both. */
function ggds_switch_missing( string $dir = GGDS_SWITCH_DIR ): array {
	return array_values( array_filter( array( 'theme/ggds/style.css', 'placeholders.json' ), static fn( $file ) => ! is_readable( $dir . $file ) ) );
}

/** One switch or undo at a time, also from two windows. The database lets go of the lock if PHP stops. */
function ggds_switch_lock(): bool {
	global $wpdb;
	return '0' !== (string) $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK( %s, 0 )', substr( 'ggds_switch_' . md5( DB_NAME . $wpdb->prefix ), 0, 60 ) ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
}

/** Let the next one start. */
function ggds_switch_unlock(): void {
	global $wpdb;
	$wpdb->get_var( $wpdb->prepare( 'SELECT RELEASE_LOCK( %s )', substr( 'ggds_switch_' . md5( DB_NAME . $wpdb->prefix ), 0, 60 ) ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
}

/** Install the GGDS theme from the copy inside this plugin, unless the same or a newer version is installed. */
function ggds_switch_install_theme() {
	$source    = GGDS_SWITCH_DIR . 'theme/ggds';
	$installed = wp_get_theme( 'ggds' );
	$bundled   = is_readable( $source . '/style.css' ) ? get_file_data( $source . '/style.css', array( 'Version' => 'Version' ) )['Version'] : '';
	if ( $installed->exists() && ( '' === $bundled || version_compare( (string) $installed->get( 'Version' ), $bundled, '>=' ) ) ) {
		return true;
	}
	if ( '' === $bundled ) {
		return new WP_Error( 'ggds_switch_no_theme', 'The GGDS theme is not installed, and this copy of GGDS Switch does not include it. Install the release zip, ggds-switch-<version>.zip, from github.com/ghana-gds/ggds/releases, not the source folder.' );
	}
	require_once ABSPATH . 'wp-admin/includes/file.php';
	if ( ! WP_Filesystem() ) {
		return new WP_Error( 'ggds_switch_files', 'WordPress cannot write to the themes folder. Upload ggds-wordpress.zip in Appearance > Themes, then try again.' );
	}
	$dest = get_theme_root() . '/ggds';
	wp_mkdir_p( $dest );
	$copied = copy_dir( $source, $dest );
	wp_clean_themes_cache();
	return is_wp_error( $copied ) ? $copied : true;
}

/** What visitors see in a post now: the page builder's own output while it is installed, or the stored content. */
function ggds_switch_source( int $id, string $builder ): string {
	$content = (string) get_post_field( 'post_content', $id );
	if ( 'elementor' === $builder && class_exists( '\Elementor\Plugin' ) ) {
		$html = (string) \Elementor\Plugin::instance()->frontend->get_builder_content( $id, false );
		return '' !== trim( $html ) ? $html : $content;
	}
	if ( 'beaver' === $builder && class_exists( 'FLBuilder' ) && method_exists( 'FLBuilder', 'render_content_by_id' ) ) {
		ob_start();
		FLBuilder::render_content_by_id( $id );
		$html = (string) ob_get_clean();
		return '' !== trim( $html ) ? $html : $content;
	}
	if ( 'siteorigin' === $builder && function_exists( 'siteorigin_panels_render' ) ) {
		return (string) siteorigin_panels_render( $id );
	}
	if ( 'oxygen' === $builder && '' === trim( $content ) ) {
		return do_shortcode( (string) get_post_meta( $id, 'ct_builder_shortcodes', true ) );
	}
	return $content;
}

/** The meta keys page builders mark their posts with. */
function ggds_switch_builder_keys(): array {
	return array_values( array_unique( array_map( static fn( $b ) => $b[1], ggds_switch_builders() ) ) );
}

/** Put back the page-builder settings a post had before the switch. */
function ggds_switch_restore_meta( int $id ): void {
	$meta = get_post_meta( $id, '_ggds_switch_meta', true );
	foreach ( is_array( $meta ) ? $meta : array() as $key => $value ) {
		update_post_meta( $id, $key, wp_slash( $value ) );
	}
}

/**
 * Keep a post's original, for undo. Never over one already kept. The content is saved last, because it marks the post
 * as started: a stop before it leaves the post untouched, and a stop after it leaves everything undo needs.
 */
function ggds_switch_keep( int $id, string $original, array $notes ): void {
	if ( metadata_exists( 'post', $id, GGDS_SWITCH_BEFORE ) ) {
		return;
	}
	$meta = array();
	foreach ( ggds_switch_builder_keys() as $key ) {
		if ( metadata_exists( 'post', $id, $key ) ) {
			$meta[ $key ] = get_post_meta( $id, $key, true );
		}
	}
	update_post_meta( $id, '_ggds_switch_meta', wp_slash( $meta ) );
	update_post_meta( $id, '_ggds_switch_notes', wp_slash( $notes ) );
	update_post_meta( $id, GGDS_SWITCH_BEFORE, wp_slash( $original ) );
}

/**
 * Clean one post. Returns what a person should check, or null when there is nothing to change; $skip is set when the
 * post has to be left as it was.
 */
function ggds_switch_clean_post( int $id, bool $dry, bool &$skip ): ?array {
	$skip     = false;
	$original = (string) get_post_field( 'post_content', $id );
	if ( ! $dry && metadata_exists( 'post', $id, GGDS_SWITCH_BEFORE ) ) {
		if ( (string) get_post_meta( $id, GGDS_SWITCH_BEFORE, true ) !== $original ) {
			return (array) ( get_post_meta( $id, '_ggds_switch_notes', true ) ?: array() ); // done before the switch stopped
		}
		// Stopped between keeping the original and saving the cleaned content: start this post again.
		ggds_switch_restore_meta( $id );
	}
	$builder = ggds_switch_builder_of( $id );
	$notes   = array();
	$new     = ggds_switch_clean( ggds_switch_source( $id, $builder ), $notes );
	if ( '' === trim( $new ) && '' !== trim( wp_strip_all_tags( $original ) ) ) {
		$skip = true;
		return array( 'Nothing readable was found in this page, so it was left as it was. Look at it and rewrite it.' );
	}
	if ( $new === $original && '' === $builder ) {
		return null;
	}
	if ( $builder ) {
		$notes[] = sprintf( 'Built with %s: check the page reads well in its new, simpler layout.', ggds_switch_builders()[ $builder ][0] ?? 'a page builder' );
	}
	$notes = array_values( array_unique( $notes ) );
	if ( $dry ) {
		return $notes;
	}
	ggds_switch_keep( $id, $original, $notes );
	// The page builder stops taking over the page, so WordPress shows the cleaned content. Its own data stays
	// (only the switch that turns it on is removed), so undo can put it back.
	foreach ( array( '_elementor_edit_mode', '_fl_builder_enabled', '_et_pb_use_builder', '_wpb_vc_js_status' ) as $key ) {
		delete_post_meta( $id, $key );
	}
	wp_update_post( wp_slash( array( 'ID' => $id, 'post_content' => $new ) ) );
	return $notes;
}

/** What a dry run would change. */
function ggds_switch_dry_run( array $details, array $menus ) {
	if ( ! wp_get_theme( 'ggds' )->exists() && in_array( 'theme/ggds/style.css', ggds_switch_missing(), true ) ) {
		return ggds_switch_install_theme(); // says what is missing, and changes nothing
	}
	$scan    = ggds_switch_scan();
	$cleaned = array();
	$skipped = array();
	foreach ( ggds_switch_post_ids() as $id ) {
		$skip  = false;
		$notes = ggds_switch_clean_post( (int) $id, true, $skip );
		if ( $skip ) {
			$skipped[ (int) $id ] = $notes;
		} elseif ( null !== $notes ) {
			$cleaned[ (int) $id ] = $notes;
		}
	}
	if ( $scan['front'] && '' !== trim( (string) get_post_field( 'post_content', $scan['front'] ) ) ) {
		$cleaned[ $scan['front'] ][] = GGDS_SWITCH_FRONT_NOTE;
	}
	return array( 'cleaned' => $cleaned, 'skipped' => $skipped, 'todo' => ggds_switch_todo( $scan, $details, $menus ) );
}

const GGDS_SWITCH_FRONT_NOTE = 'This is the homepage. GGDS has its own homepage, so the old layout is kept as a draft page, "Old homepage", to reuse its words.';

/** How long one step of the switch may work in a browser's request, in seconds: well inside the server's own limit. */
function ggds_switch_step_seconds(): int {
	$limit = (int) ini_get( 'max_execution_time' );
	return max( 1, (int) apply_filters( 'ggds_switch_step_seconds', $limit > 0 ? min( 10, intdiv( $limit, 3 ) ) : 10 ) );
}

/**
 * The switch. $details and $menus are as ggds_switch_scan() proposes them; $dry only reports what would change.
 * With $seconds, it stops after about that long and returns array( 'unfinished' => true ): call it again to carry on.
 * Called after a switch that stopped, it carries on from there.
 */
function ggds_switch_run( array $details, array $menus, bool $dry = false, int $seconds = 0 ) {
	if ( ggds_switch_done() ) {
		return new WP_Error( 'ggds_switch_done', 'This website has already been switched to GGDS. Undo the switch first to run it again.' );
	}
	if ( $dry ) {
		return ggds_switch_dry_run( $details, $menus );
	}
	if ( ! ggds_switch_lock() ) {
		return new WP_Error( 'ggds_switch_busy', 'The switch is already running, perhaps in another window. Wait a minute, then look again.' );
	}
	try {
		return ggds_switch_step( $details, $menus, $seconds );
	} finally {
		ggds_switch_unlock();
	}
}

/** One step of the switch, or all of it ($seconds 0). Only ggds_switch_run() calls it, holding the lock. */
function ggds_switch_step( array $details, array $menus, int $seconds ) {
	$stop = $seconds > 0 ? microtime( true ) + $seconds : INF;
	wp_cache_delete( GGDS_SWITCH_BACKUP, 'options' );
	if ( ggds_switch_done() ) {
		return new WP_Error( 'ggds_switch_done', 'This website has already been switched to GGDS. Undo the switch first to run it again.' );
	}
	$installed = ggds_switch_install_theme();
	if ( is_wp_error( $installed ) ) {
		return $installed;
	}
	wp_raise_memory_limit( 'admin' );
	// Content is saved exactly as cleaned (and, on undo, exactly as it was): WordPress's HTML filter would
	// otherwise take embedded videos out for some users.
	kses_remove_filters();

	$backup = get_option( GGDS_SWITCH_BACKUP );
	if ( ! is_array( $backup ) ) {
		$scan = ggds_switch_scan();
		// GGDS's settings as they were before this switch, or before the first preview wrote to them.
		$pre    = get_option( 'ggds_switch_premods' );
		$backup = array(
			'when'       => time(),
			'stylesheet' => get_stylesheet(),
			'template'   => get_template(),
			'ggds_mods'  => is_array( $pre ) ? $pre['mods'] : get_option( 'theme_mods_ggds', null ),
			'draft'      => 0,
			'unfinished' => array(
				'scan'    => array_intersect_key( $scan, array_flip( array( 'front', 'logo', 'widgets', 'comments', 'plugins' ) ) ),
				'after'   => 0,
				'trying'  => 0,
				'tries'   => 0,
				'skipped' => array(),
			),
		);
	}
	$at            = &$backup['unfinished'];
	$at['details'] = $details;
	$at['menus']   = $menus;
	update_option( GGDS_SWITCH_BACKUP, $backup, false );
	delete_option( 'ggds_switch_premods' );

	// Oldest first, so "after" says exactly which posts are done, also when new ones are written meanwhile.
	$ids = array_map( 'intval', ggds_switch_post_ids() );
	sort( $ids );
	foreach ( $ids as $id ) {
		if ( $id <= $at['after'] || $id === (int) $backup['draft'] ) {
			continue;
		}
		// Still marked as being worked on: the last request died on this post. Once can be bad luck; a post that
		// does it three times would stop the switch for ever, so it is left as it was.
		$at['tries']  = $id === $at['trying'] ? $at['tries'] + 1 : 1;
		$at['trying'] = $id;
		if ( $at['tries'] > 3 ) {
			ggds_switch_restore_post( $id );
			$at['skipped'][ $id ] = array( 'The server ran out of time or memory on this page three times, so it was left as it was. Look at it and rewrite it.' );
		} else {
			update_option( GGDS_SWITCH_BACKUP, $backup, false );
			$skip  = false;
			$notes = ggds_switch_clean_post( $id, false, $skip );
			if ( $skip ) {
				$at['skipped'][ $id ] = $notes;
			}
		}
		$at['after'] = $id;
		if ( microtime( true ) >= $stop && $id !== end( $ids ) ) {
			$at['trying'] = 0;
			update_option( GGDS_SWITCH_BACKUP, $backup, false );
			return array( 'unfinished' => true );
		}
	}
	$at['trying'] = 0;
	update_option( GGDS_SWITCH_BACKUP, $backup, false );

	// The homepage: GGDS has its own (the question, search, common tasks and main sections). The old layout is
	// kept as a draft, so its words can be reused.
	$scan  = $at['scan'];
	$front = (int) $scan['front'];
	$words = $front ? (string) get_post_field( 'post_content', $front ) : '';
	if ( '' !== trim( $words ) ) {
		if ( ! $backup['draft'] ) {
			$backup['draft'] = (int) wp_insert_post( wp_slash( array( 'post_type' => 'page', 'post_status' => 'draft', 'post_title' => 'Old homepage (kept by GGDS Switch)', 'post_content' => $words ) ) );
			update_option( GGDS_SWITCH_BACKUP, $backup, false );
		}
		ggds_switch_keep( $front, $words, array() );
		wp_update_post( array( 'ID' => $front, 'post_content' => '' ) );
	}

	// What a person should check, from the notes kept with each page (also from steps before this one).
	$cleaned = array();
	foreach ( ggds_switch_kept_ids() as $id ) {
		$cleaned[ $id ] = (array) ( get_post_meta( $id, '_ggds_switch_notes', true ) ?: array() );
	}
	if ( $backup['draft'] ) {
		$cleaned[ $front ][] = GGDS_SWITCH_FRONT_NOTE;
	}
	$skipped = $at['skipped'];
	$todo    = ggds_switch_todo( $scan, $details, $menus );

	// GGDS's settings: the institution's details, the logo and the menus. Kept apart from the old theme's, which
	// stay as they were.
	$old_mods = (array) get_option( 'theme_mods_' . $backup['stylesheet'], array() );
	$mods     = is_array( $backup['ggds_mods'] ) ? $backup['ggds_mods'] : array();
	foreach ( ggds_defaults_for_switch() as $key ) {
		if ( isset( $details[ $key ] ) && '' !== (string) $details[ $key ] ) {
			$mods[ 'ggds_' . $key ] = (string) $details[ $key ];
		}
	}
	if ( ! empty( $old_mods['custom_logo'] ) ) {
		$mods['custom_logo'] = (int) $old_mods['custom_logo'];
	}
	$mods['nav_menu_locations'] = array_filter( array_map( 'intval', $menus ) );
	update_option( 'theme_mods_ggds', $mods );
	switch_theme( 'ggds' );
	// WordPress would otherwise guess, on the next page load, which old menu goes where, and replace the menus
	// chosen here.
	delete_option( 'theme_switch_menu_locations' );
	update_option( GGDS_SWITCH_REPORT, array( 'when' => time(), 'cleaned' => $cleaned, 'skipped' => $skipped, 'todo' => $todo, 'draft' => $backup['draft'] ), false );
	unset( $at, $backup['unfinished'] );
	update_option( GGDS_SWITCH_BACKUP, $backup, false );
	return array( 'cleaned' => $cleaned, 'skipped' => $skipped, 'todo' => $todo );
}

/** The GGDS theme's settings that the switch can fill in (inc/settings.php in the theme). */
function ggds_defaults_for_switch(): array {
	return array( 'short_name', 'initials', 'country', 'theme', 'official_host', 'register_url', 'hero_title', 'search_placeholder', 'purpose', 'address', 'email', 'phone', 'contact_url' );
}

/** What a person should do after the switch, in plain words. */
function ggds_switch_todo( array $scan, array $details, array $menus ): array {
	$todo = array();
	if ( empty( $details['official_host'] ) ) {
		$todo[] = 'Set your official address (such as example.gov.gh) in Appearance > Customise > GGDS. Until then the banner says this copy is not the official website.';
	}
	if ( ! $scan['logo'] ) {
		$todo[] = 'Add your approved logo in Appearance > Customise > Site identity. Until then a badge shows your initials.';
	}
	if ( empty( $menus['tasks'] ) ) {
		$todo[] = 'Add 3 to 6 common tasks, the things people most often come to do, to a menu in the "Common tasks" place (Appearance > Menus). They show under the homepage search.';
	}
	$top = 0;
	foreach ( ! empty( $menus['primary'] ) ? ( wp_get_nav_menu_items( (int) $menus['primary'] ) ?: array() ) : array() as $item ) {
		$top += (int) ! (int) $item->menu_item_parent;
	}
	if ( $top > 6 ) {
		$todo[] = sprintf( 'Your main menu has %d sections. GGDS shows 3 to 6 at the top: keep the ones people use most, and put the rest under them.', $top );
	}
	if ( empty( $menus['primary'] ) ) {
		$todo[] = 'Choose a main menu (3 to 6 sections) in Appearance > Menus, in the "Main sections" place.';
	}
	if ( empty( $menus['legal'] ) ) {
		$todo[] = 'Make a "Footer links" menu with your Accessibility, Privacy and Contact pages.';
	}
	if ( $scan['widgets'] ) {
		$todo[] = sprintf( 'The old theme\'s sidebars had %d widgets. GGDS has no sidebars: put anything people need into your pages.', $scan['widgets'] );
	}
	if ( $scan['comments'] ) {
		$todo[] = sprintf( 'Comments are off in GGDS. The %d existing comments are kept, but not shown.', $scan['comments'] );
	}
	if ( $scan['plugins'] ) {
		$todo[] = 'These plugins may add inline scripts or styles, which a strict security policy blocks: ' . implode( ', ', $scan['plugins'] ) . '. Check your pages with them, and deactivate the ones you no longer need. The page builder can go once you are happy with your pages.';
	}
	return $todo;
}

/** Put one post back exactly as it was before the switch. Safe to repeat: its original goes only once it is back. */
function ggds_switch_restore_post( int $id ): void {
	global $wpdb;
	if ( metadata_exists( 'post', $id, GGDS_SWITCH_BEFORE ) ) {
		ggds_switch_restore_meta( $id );
		// Written straight to the database, so no filter (WordPress's own or a plugin's) changes a single byte.
		$wpdb->update( $wpdb->posts, array( 'post_content' => (string) get_post_meta( $id, GGDS_SWITCH_BEFORE, true ) ), array( 'ID' => $id ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
		clean_post_cache( $id );
	}
	delete_post_meta( $id, GGDS_SWITCH_BEFORE );
	delete_post_meta( $id, '_ggds_switch_meta' );
	delete_post_meta( $id, '_ggds_switch_notes' );
}

/**
 * Undo the switch, finished or not: the old theme, every page's original content and page-builder settings, and
 * GGDS's settings. If it stops part-way, run it again: the undo record goes last.
 */
function ggds_switch_undo() {
	$backup = get_option( GGDS_SWITCH_BACKUP );
	if ( ! is_array( $backup ) && ! ggds_switch_unfinished() ) {
		return new WP_Error( 'ggds_switch_not_done', 'There is no switch to undo.' );
	}
	if ( ! ggds_switch_lock() ) {
		return new WP_Error( 'ggds_switch_busy', 'The switch is still running, perhaps in another window. Wait a minute, then try again.' );
	}
	try {
		// Every post with an original, not a list in the record: that also finds the posts a switch by GGDS Switch
		// 0.6.2 or earlier changed and then lost track of.
		foreach ( ggds_switch_kept_ids() as $id ) {
			ggds_switch_restore_post( $id );
		}
		if ( ! is_array( $backup ) ) {
			return true; // it stopped before the theme and the settings changed
		}
		if ( ! empty( $backup['draft'] ) && get_post( (int) $backup['draft'] ) ) {
			wp_delete_post( (int) $backup['draft'], true );
		}
		if ( null === $backup['ggds_mods'] ) {
			delete_option( 'theme_mods_ggds' );
		} else {
			update_option( 'theme_mods_ggds', $backup['ggds_mods'] );
		}
		if ( get_stylesheet() !== (string) $backup['stylesheet'] && wp_get_theme( (string) $backup['stylesheet'] )->exists() ) {
			switch_theme( (string) $backup['stylesheet'] );
			delete_option( 'theme_switch_menu_locations' ); // the old theme's menus, as they were
		}
		delete_option( GGDS_SWITCH_BACKUP );
		delete_option( GGDS_SWITCH_REPORT );
		return true;
	} finally {
		ggds_switch_unlock();
	}
}
