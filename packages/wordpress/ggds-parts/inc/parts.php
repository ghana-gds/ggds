<?php
/**
 * The parts as blocks and shortcodes, and the styles and script they need.
 *
 * With the GGDS theme, which shows every one of them itself, they show nothing (a second header would be a mistake),
 * and no styles or script are added. Icons work either way.
 *
 * @package GGDS_Parts
 */

defined( 'ABSPATH' ) || exit;

/** Each part: its block's name => [ its shortcode, its name in the editor, what it is, its icon there ]. */
function ggds_parts_list(): array {
	return array(
		'banner'      => array( 'ggds_banner', 'GGDS banner', 'The official government website banner. First on the page, full width.', 'flag' ),
		'header'      => array( 'ggds_header', 'GGDS header', 'Your logo and name, your main sections and search. Full width.', 'admin-site' ),
		'footer'      => array( 'ggds_footer', 'GGDS footer', 'Your contact details, footer sections and links. Full width.', 'align-full-width' ),
		'tab-bar'     => array( 'ggds_tab_bar', 'GGDS tab bar', 'Home, your first three sections and search, at the bottom of the screen on phones.', 'smartphone' ),
		'breadcrumbs' => array( 'ggds_breadcrumbs', 'GGDS breadcrumbs', 'Links to the pages above this one.', 'arrow-right-alt2' ),
		'reviewed'    => array( 'ggds_reviewed', 'GGDS page last reviewed', 'The day this page was last saved.', 'calendar-alt' ),
	);
}

/** One part's HTML. */
function ggds_parts_render( string $part ): string {
	if ( GGDS_PARTS_IN_THEME ) {
		return '';
	}
	switch ( $part ) {
		case 'banner':
			return ggds_banner();
		case 'header':
			return ggds_header();
		case 'footer':
			return ggds_footer();
		case 'tab-bar':
			return ggds_tab_bar();
		case 'breadcrumbs':
			return ggds_breadcrumbs();
		case 'reviewed':
			// The page people are on, not the last one a list on it went through. In the editor there is no such page:
			// WordPress says which one is being edited.
			if ( is_singular() ) {
				return ggds_updated( get_queried_object_id() );
			}
			return wp_is_serving_rest_request() ? ggds_updated() : '';
	}
	return '';
}

add_action(
	'init',
	static function () {
		$version = (string) get_file_data( GGDS_PARTS_FILE, array( 'v' => 'Version' ) )['v'];
		$url     = plugins_url( '', GGDS_PARTS_FILE );
		wp_register_script( 'ggds-parts-editor', $url . '/js/editor.js', array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-server-side-render' ), $version, true );
		wp_localize_script( 'ggds-parts-editor', 'ggdsParts', array_map( static fn( $p ) => array( 'title' => $p[1], 'icon' => $p[3] ), ggds_parts_list() ) );
		$styles = array();
		if ( ! GGDS_PARTS_IN_THEME ) {
			// WordPress's editor draws the page at the browser's own text size, whatever the website's.
			wp_register_style( 'ggds-parts-editor', $url . '/assets/ggds-embed.min.css', array(), $version );
			$styles = array( 'ggds-parts-editor' );
			$theme  = (string) ggds_mod( 'theme' );
			if ( '' !== $theme && is_readable( GGDS_PARTS_DIR . 'assets/themes/' . $theme . '.css' ) ) {
				wp_register_style( 'ggds-parts-editor-theme', $url . '/assets/themes/' . $theme . '.css', array( 'ggds-parts-editor' ), $version );
				$styles[] = 'ggds-parts-editor-theme';
			}
		}
		foreach ( ggds_parts_list() as $part => [ $shortcode, $title, $description, $icon ] ) {
			$full = in_array( $part, array( 'banner', 'header', 'footer', 'tab-bar' ), true );
			register_block_type(
				'ggds/' . $part,
				array(
					'api_version'           => 3,
					'title'                 => $title,
					'description'           => $description,
					'category'              => 'ggds',
					'icon'                  => $icon,
					'supports'              => array( 'html' => false, 'multiple' => false, 'reusable' => false, 'customClassName' => false, 'inserter' => ! GGDS_PARTS_IN_THEME ),
					'editor_script_handles' => array( 'ggds-parts-editor' ),
					'editor_style_handles'  => $styles,
					// A block theme keeps what is in it to the width of its text, except what says it is full width.
					'render_callback'       => static fn() => $full ? (string) preg_replace( '/ class="/', ' class="alignfull ', ggds_parts_render( $part ), 1 ) : ggds_parts_render( $part ),
				)
			);
			add_shortcode( $shortcode, static fn() => ggds_parts_render( $part ) );
		}
		// [ggds_icon name="search"]: one of GGDS's icons, beside words that say the same.
		add_shortcode(
			'ggds_icon',
			static function ( $atts ): string {
				$atts = shortcode_atts( array( 'name' => '', 'size' => '' ), $atts );
				return '' === $atts['name'] ? '' : ggds_icon( sanitize_key( $atts['name'] ), 'lg' === $atts['size'] ? 'ggds-icon ggds-icon--lg' : 'ggds-icon' );
			}
		);
		if ( ! GGDS_PARTS_IN_THEME ) {
			// Their own names, so they never take the place of this theme's menus.
			register_nav_menus(
				array(
					'ggds-primary' => 'GGDS: main sections (header and tab bar)',
					'ggds-footer'  => 'GGDS: footer sections (each with up to five pages under it)',
					'ggds-legal'   => 'GGDS: footer links (Accessibility, Privacy, Disclaimer)',
				)
			);
		}
	}
);

// The day a page or post was last saved, in its head, as the GGDS theme gives it (inc/standards.php there).
add_action(
	'wp_head',
	static function () {
		if ( GGDS_PARTS_IN_THEME || ! is_singular() ) {
			return;
		}
		$day = (string) get_post_modified_time( 'Y-m-d', false, get_queried_object_id() );
		if ( '' !== $day ) {
			echo '<meta name="dcterms.modified" content="' . esc_attr( $day ) . '">' . "\n";
		}
	},
	2
);

add_filter( 'block_categories_all', static fn( array $categories ): array => array_merge( $categories, array( array( 'slug' => 'ggds', 'title' => 'GGDS' ) ) ) );

/** Whether 1rem is 10px on this website: as set in Settings > GGDS, or, until someone does, whether its theme is Bricks. */
function ggds_parts_is_10px(): bool {
	$set = (string) ggds_stored( 'ggds_root' );
	return '' === $set ? 'bricks' === get_template() : '10' === $set;
}

// After the theme's and the page builder's.
add_action(
	'wp_enqueue_scripts',
	static function () {
		if ( GGDS_PARTS_IN_THEME ) {
			return;
		}
		$version = (string) get_file_data( GGDS_PARTS_FILE, array( 'v' => 'Version' ) )['v'];
		$url     = plugins_url( 'assets', GGDS_PARTS_FILE );
		wp_enqueue_style( 'ggds-parts', $url . ( ggds_parts_is_10px() ? '/ggds-embed-10px.min.css' : '/ggds-embed.min.css' ), array(), $version );
		$theme = (string) ggds_mod( 'theme' );
		if ( '' !== $theme && is_readable( GGDS_PARTS_DIR . 'assets/themes/' . $theme . '.css' ) ) {
			wp_enqueue_style( 'ggds-parts-theme', $url . '/themes/' . $theme . '.css', array( 'ggds-parts' ), $version );
		}
		wp_enqueue_script_module( 'ggds-parts', $url . '/js/auto.js', array(), $version );
		wp_enqueue_script_module( 'ggds-parts-watch', plugins_url( 'js/watch.js', GGDS_PARTS_FILE ), array(), $version );
	},
	100
);
