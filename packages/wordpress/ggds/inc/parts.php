<?php
/**
 * GGDS page parts: the same markup as the GGDS documentation (docs/parts.mjs), @ggds/astro and ggds-django.
 * A test renders them in WordPress and compares them with the documentation's. The GGDS Parts plugin carries a copy
 * of this file (packages/wordpress/build.mjs): what differs between the two is in each one's store.php.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;

/** A GGDS line icon (the @ggds/icons set, copied into assets/icons.json), hidden from screen readers. */
function ggds_icon( string $name, string $cls = 'ggds-icon' ): string {
	static $icons = null;
	if ( null === $icons ) {
		$file  = ggds_dir() . '/assets/icons.json';
		$icons = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : array();
	}
	$path = $icons[ $name ] ?? ( $icons['services'] ?? '' );
	return '<svg class="' . esc_attr( $cls ) . '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' . $path . '</svg>';
}

/** One of the institution's details (inc/settings.php), with its default. */
function ggds_mod( string $key ) {
	$defaults = ggds_defaults();
	return ggds_stored( 'ggds_' . $key, $defaults[ $key ] ?? '' );
}

/** The institution's short name: the setting, or the initials of the site title. */
function ggds_short_name(): string {
	$short = trim( (string) ggds_mod( 'short_name' ) );
	return '' !== $short ? $short : ggds_initials( get_bloginfo( 'name' ) );
}

function ggds_initials( string $name ): string {
	$words = preg_split( '/\s+/', preg_replace( '/[^\p{L}\s]/u', ' ', $name ) );
	$skip  = array( 'of', 'and', 'for', 'the', 'in', 'on' );
	$out   = '';
	foreach ( $words as $w ) {
		if ( '' !== $w && ! in_array( strtolower( $w ), $skip, true ) ) {
			$out .= mb_strtoupper( mb_substr( $w, 0, 1 ) );
		}
	}
	return mb_substr( $out, 0, 4 );
}

/** The government website banner. Official when the site is served from the official address in the settings. */
function ggds_banner(): string {
	$host       = trim( (string) ggds_mod( 'official_host' ) );
	$short      = ggds_short_name();
	$here       = (string) wp_parse_url( home_url(), PHP_URL_HOST );
	$unofficial = '' === $host || strtolower( $host ) !== strtolower( $here );
	$register   = (string) ggds_mod( 'register_url' );
	$text       = $unofficial ? sprintf( 'This copy is not the %s’s official website', esc_html( $short ) ) : 'An official website of the Government of Ghana';
	if ( '' === $host ) {
		$address = sprintf( 'The %s has not confirmed its official address yet.', esc_html( $short ) );
	} elseif ( $unofficial ) {
		$address = sprintf( 'The %s’s official website is <strong>%s</strong>.', esc_html( $short ), esc_html( $host ) );
	} else {
		$address = sprintf( 'The official address of this website is <strong>%s</strong>.', esc_html( $host ) );
	}
	$flag = '<svg class="ggds-banner__flag" viewBox="0 0 30 20" aria-hidden="true" focusable="false"><rect class="ggds-banner__flag-red" width="30" height="6.67"/><rect class="ggds-banner__flag-gold" y="6.67" width="30" height="6.67"/><rect class="ggds-banner__flag-green" y="13.33" width="30" height="6.67"/><polygon class="ggds-banner__flag-star" points="15,6.8 15.73,8.99 18.04,9.01 16.19,10.39 16.88,12.59 15,11.25 13.12,12.59 13.81,10.39 11.96,9.01 14.27,8.99"/></svg>';
	return '<section class="ggds-banner' . ( $unofficial ? ' ggds-banner--unofficial' : '' ) . '" aria-label="Official government website">
  <details class="ggds-banner__details ggds-container">
    <summary class="ggds-banner__summary">' . $flag . '<span class="ggds-banner__text">' . $text . '</span> <span class="ggds-banner__toggle">How to tell</span></summary>
    <div class="ggds-banner__content">
      <div class="ggds-banner__item"><p class="ggds-banner__heading">Check the address</p><p>' . $address . ' Most government websites end in <strong>.gov.gh</strong>, but some official websites do not. You can check it in the <a href="' . esc_url( $register ) . '">register of official government websites</a>.</p></div>
      <div class="ggds-banner__item"><p class="ggds-banner__heading">A padlock is not proof</p><p>A padlock or <strong>https://</strong> before the address means your connection to the website is private. It does not show who runs the website.</p></div>
      <div class="ggds-banner__item"><p class="ggds-banner__heading">We will never ask for your PIN</p><p>Government officials will never ask for your PIN, password or mobile money code, by phone, by SMS or on a website.</p></div>
    </div>
  </details>
</section>';
}

/**
 * The institution's mark: its logo (Appearance > Customise > Site identity), or its initials until there is one.
 * A logo wider than tall (a wordmark) keeps its shape: it gets the class's --wide form and no fixed width.
 */
function ggds_mark( string $cls = 'ggds-header__logo' ): string {
	$logo_id = (int) ggds_stored( 'custom_logo' );
	if ( $logo_id ) {
		$img = wp_get_attachment_image_src( $logo_id, 'medium' );
		if ( $img && $img[0] ) {
			$size = 'ggds-footer__logo' === $cls ? 48 : 44;
			$wide = ! empty( $img[1] ) && ! empty( $img[2] ) && $img[1] > $img[2] * 1.2;
			$cls  = $wide ? $cls . ' ' . $cls . '--wide' : $cls;
			$w    = $wide ? '' : ' width="' . $size . '"';
			return '<img class="' . esc_attr( $cls ) . '" src="' . esc_url( $img[0] ) . '" alt=""' . $w . ' height="' . $size . '">';
		}
	}
	$initials = trim( (string) ggds_mod( 'initials' ) );
	return '<span class="ggds-header__monogram" aria-hidden="true">' . esc_html( '' !== $initials ? $initials : ggds_short_name() ) . '</span>';
}

/** Top-level items of a menu location, each with its children: [ [ 'label', 'href', 'description', 'children' ] ]. */
function ggds_menu( string $location ): array {
	$menu = ggds_menu_id( $location );
	// No menu in this place: a menu with the place's own name, as an import from the website builder makes them, so
	// an imported website needs no Appearance > Menus step. A menu chosen in Appearance > Menus always comes first.
	if ( ! $menu ) {
		$names = array( 'primary' => 'Main sections', 'tasks' => 'Common tasks', 'footer' => 'Footer sections', 'legal' => 'Footer links' );
		$named = isset( $names[ $location ] ) ? wp_get_nav_menu_object( $names[ $location ] ) : false;
		$menu  = $named ? (int) $named->term_id : 0;
	}
	if ( ! $menu ) {
		return array();
	}
	$items = wp_get_nav_menu_items( $menu ) ?: array();
	$top   = array();
	foreach ( $items as $item ) {
		if ( ! (int) $item->menu_item_parent ) {
			$top[ $item->ID ] = array( 'label' => $item->title, 'href' => $item->url, 'description' => $item->description, 'children' => array() );
		}
	}
	foreach ( $items as $item ) {
		$parent = (int) $item->menu_item_parent;
		if ( $parent && isset( $top[ $parent ] ) ) {
			$top[ $parent ]['children'][] = array( 'label' => $item->title, 'href' => $item->url );
		}
	}
	return array_values( $top );
}

/** The href of the main section the current page is in: the longest menu address the current address starts with. */
function ggds_current_section( array $items ): string {
	$path = (string) wp_parse_url( $_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	$best = '';
	foreach ( $items as $item ) {
		$item_path = (string) wp_parse_url( $item['href'], PHP_URL_PATH );
		if ( '' !== $item_path && '/' !== $item_path && str_starts_with( trailingslashit( $path ), trailingslashit( $item_path ) ) && strlen( $item_path ) > strlen( (string) wp_parse_url( $best, PHP_URL_PATH ) ) ) {
			$best = $item['href'];
		}
	}
	return $best;
}

/** The header: flag line, logo or initials, name and country, the main sections (menu "Main"), and Search. */
function ggds_header(): string {
	$name    = get_bloginfo( 'name' );
	$country = (string) ggds_mod( 'country' );
	$nav     = ggds_menu( 'primary' );
	$current = ggds_current_section( $nav );
	$items   = array();
	foreach ( $nav as $n ) {
		$items[] = '<li><a class="ggds-header__link" href="' . esc_url( $n['href'] ) . '"' . ( $n['href'] === $current ? ' aria-current="page"' : '' ) . '>' . esc_html( $n['label'] ) . '</a></li>';
	}
	return '<header class="ggds-header">
  <div class="ggds-container ggds-header__inner">
    <a class="ggds-header__identity" href="' . esc_url( home_url( '/' ) ) . '">
      ' . ggds_mark() . '
      <span class="ggds-header__text">
        <span class="ggds-header__name' . ( mb_strlen( $name ) > 45 ? ' ggds-header__name--long' : '' ) . '">' . esc_html( $name ) . '</span>
        ' . ( '' !== $country ? '<span class="ggds-header__country">' . esc_html( $country ) . '</span>' : '' ) . '
        <span class="ggds-visually-hidden"> – home</span>
      </span>
    </a>
    <nav class="ggds-header__nav" id="ggds-header-nav" aria-label="Main">
      <ul class="ggds-header__list">
        ' . implode( "\n        ", $items ) . '
      </ul>
    </nav>
    <a class="ggds-header__search" href="' . esc_url( home_url( '/?s=' ) ) . '">' . ggds_icon( 'search', 'ggds-header__icon' ) . '<span class="ggds-header__search-label">Search</span></a>
    <button type="button" class="ggds-header__menu-button" aria-controls="ggds-header-nav" aria-expanded="false" hidden>' . ggds_icon( 'menu', 'ggds-header__icon ggds-header__icon--menu' ) . ggds_icon( 'close', 'ggds-header__icon ggds-header__icon--close' ) . '<span class="ggds-visually-hidden">Menu</span></button>
  </div>
</header>';
}

/**
 * One search box and its button as a single control (GGDS Search). It sends s to the site's search with GET, so it
 * works without JavaScript. $inverse: on a coloured band (the hero).
 */
function ggds_search( string $id = 'search-q', string $placeholder = '', bool $inverse = false, string $value = '' ): string {
	return '<form class="ggds-search' . ( $inverse ? ' ggds-search--inverse' : '' ) . '" action="' . esc_url( home_url( '/' ) ) . '" method="get" role="search">
        <label class="ggds-visually-hidden" for="' . esc_attr( $id ) . '">' . esc_html__( 'Search this website', 'ggds' ) . '</label>
        <input class="ggds-search__input" id="' . esc_attr( $id ) . '" name="s" type="search"' . ( '' !== $value ? ' value="' . esc_attr( $value ) . '"' : '' ) . ' required minlength="2" enterkeyhint="search" autocomplete="off"' . ( '' !== $placeholder ? ' placeholder="' . esc_attr( $placeholder ) . '"' : '' ) . '>
        <button class="ggds-search__button" type="submit">' . ggds_icon( 'search', 'ggds-search__icon' ) . '<span class="ggds-search__label">' . esc_html__( 'Search', 'ggds' ) . '</span></button>
      </form>';
}

/**
 * A few task links under a search, the most used first (GGDS Chips): one row people swipe on phones. $items: links
 * from ggds_menu(), at most six shown. Empty when there are none.
 */
function ggds_chips( string $label, string $id, array $items, bool $inverse = false ): string {
	if ( ! $items ) {
		return '';
	}
	$links = array();
	foreach ( array_slice( $items, 0, 6 ) as $t ) {
		$links[] = '<li><a class="ggds-chip" href="' . esc_url( $t['href'] ) . '">' . esc_html( $t['label'] ) . '</a></li>';
	}
	$mod = $inverse ? ' ggds-chips__label--inverse' : '';
	return '
      <p class="ggds-chips__label' . $mod . '" id="' . esc_attr( $id ) . '">' . esc_html( $label ) . '</p>
      <ul class="ggds-chips' . ( $inverse ? ' ggds-chips--inverse' : '' ) . '" aria-labelledby="' . esc_attr( $id ) . '">
        ' . implode( "\n        ", $links ) . '
      </ul>';
}

/** The homepage hero: purpose (the site's tagline), question, search, and common tasks (menu "Common tasks"). */
function ggds_hero(): string {
	$purpose = get_bloginfo( 'description' );
	return '<section class="ggds-hero" aria-labelledby="hero-title">
  <div class="ggds-hero__inner">
    <div class="ggds-hero__body">
      ' . ( '' !== $purpose ? '<p class="ggds-hero__purpose">' . esc_html( $purpose ) . '</p>' : '' ) . '
      <h1 class="ggds-hero__title" id="hero-title">' . esc_html( (string) ggds_mod( 'hero_title' ) ) . '</h1>
      ' . ggds_search( 'hero-q', (string) ggds_mod( 'search_placeholder' ), true ) . ggds_chips( __( 'Common tasks:', 'ggds' ), 'hero-tasks', ggds_menu( 'tasks' ), true ) . '
    </div>
  </div>
</section>';
}

/** The footer: flag band, the institution and its contact details, its sections (menu "Footer") and the bottom bar (menu "Footer links"). */
function ggds_footer(): string {
	$name     = get_bloginfo( 'name' );
	$purpose  = (string) ggds_mod( 'purpose' );
	$address  = (string) ggds_mod( 'address' );
	$email    = (string) ggds_mod( 'email' );
	$phone    = (string) ggds_mod( 'phone' );
	$more     = (string) ggds_mod( 'contact_url' );
	$contact  = '';
	if ( $address || $email || $phone ) {
		$contact = '
      <address class="ggds-footer__contact">
        ' . ( $address ? '<span>' . esc_html( $address ) . '</span>' : '' ) . '
        ' . ( $email ? '<a href="mailto:' . esc_attr( $email ) . '">' . esc_html( $email ) . '</a>' : '' ) . '
        ' . ( $phone ? '<span>General enquiries: ' . esc_html( $phone ) . '</span>' : '' ) . '
      </address>
      ' . ( $more ? '<p class="ggds-footer__more"><a href="' . esc_url( $more ) . '">All contact details and offices</a></p>' : '' );
	}
	$sections = '';
	foreach ( ggds_menu( 'footer' ) as $s ) {
		$links = array();
		foreach ( array_slice( $s['children'], 0, 5 ) as $l ) {
			$links[] = '<li><a href="' . esc_url( $l['href'] ) . '">' . esc_html( $l['label'] ) . '</a></li>';
		}
		$sections .= '
      <nav class="ggds-footer__section" aria-label="' . esc_attr( $s['label'] ) . '">
        <p class="ggds-footer__heading"><a href="' . esc_url( $s['href'] ) . '">' . esc_html( $s['label'] ) . '</a></p>
        <ul class="ggds-footer__list">
          ' . implode( "\n          ", $links ) . '
        </ul>
      </nav>';
	}
	$social = ggds_footer_social();
	if ( '' !== $social ) {
		$sections .= "\n      " . $social;
	}
	$bar = array();
	foreach ( ggds_menu( 'legal' ) as $l ) {
		$bar[] = '<li><a href="' . esc_url( $l['href'] ) . '">' . esc_html( $l['label'] ) . '</a></li>';
	}
	return '<footer class="ggds-footer">
  <div class="ggds-container ggds-footer__main">
    <div>
      <p class="ggds-footer__identity">' . ggds_mark( 'ggds-footer__logo' ) . '<span>' . esc_html( $name ) . '</span></p>
      ' . ( $purpose ? '<p class="ggds-footer__purpose">' . esc_html( $purpose ) . '</p>' : '' ) . $contact . '
    </div>
    <div class="ggds-footer__sections">' . $sections . '
    </div>
  </div>
  <div class="ggds-footer__bottom">
    <ul class="ggds-container ggds-footer__bar">
      <li>© ' . esc_html( wp_date( 'Y' ) ) . ' ' . esc_html( $name ) . '</li>
      ' . implode( "\n      ", $bar ) . '
    </ul>
  </div>
</footer>';
}

/**
 * The institution's official social media accounts (Appearance > Customise > GGDS: official social media), as one
 * more footer section: plain links with each platform's name, never icons alone (Volume III, D1.4). Nothing when
 * no account is set.
 */
function ggds_footer_social(): string {
	$links = array();
	foreach ( ggds_social_accounts() as $key => [ $name ] ) {
		$url = ggds_sanitize_social_url( ggds_stored( 'ggds_social_' . $key ) );
		if ( '' !== $url ) {
			$links[] = '<li><a href="' . esc_url( $url ) . '" rel="me">' . esc_html( $name ) . '</a></li>';
		}
	}
	if ( ! $links ) {
		return '';
	}
	$label = __( 'Follow us', 'ggds' );
	return '<nav class="ggds-footer__section ggds-footer__social" aria-label="' . esc_attr( $label ) . '">
        <p class="ggds-footer__heading">' . esc_html( $label ) . '</p>
        <ul class="ggds-footer__list">
          ' . implode( "\n          ", $links ) . '
        </ul>
      </nav>';
}

/** The tab bar on phones: Home, the first three main sections, and Search. */
function ggds_tab_bar(): string {
	$nav     = ggds_menu( 'primary' );
	$current = is_front_page() ? home_url( '/' ) : ( is_search() ? home_url( '/?s=' ) : ggds_current_section( $nav ) );
	$icons   = array( 'services', 'building', 'help' );
	$tabs    = array( array( 'Home', home_url( '/' ), 'home' ) );
	foreach ( array_slice( $nav, 0, 3 ) as $i => $n ) {
		$tabs[] = array( $n['label'], $n['href'], $icons[ $i ] );
	}
	$tabs[] = array( 'Search', home_url( '/?s=' ), 'search' );
	$out    = array();
	foreach ( $tabs as $t ) {
		$out[] = '<li><a class="ggds-tab-bar__link" href="' . esc_url( $t[1] ) . '"' . ( $t[1] === $current ? ' aria-current="page"' : '' ) . '>' . ggds_icon( $t[2], 'ggds-tab-bar__icon' ) . '<span>' . esc_html( $t[0] ) . '</span></a></li>';
	}
	return '<nav class="ggds-tab-bar" aria-label="Quick links">
  <ul class="ggds-tab-bar__list">
    ' . implode( "\n    ", $out ) . '
  </ul>
</nav>';
}

/** Breadcrumbs: Home, then the page's parents (pages) or the posts page (posts). The heading names the current page. */
function ggds_breadcrumbs(): string {
	if ( is_front_page() ) {
		return '';
	}
	$crumbs = array( array( 'Home', home_url( '/' ) ) );
	if ( is_page() ) {
		foreach ( array_reverse( get_post_ancestors( get_queried_object_id() ) ) as $id ) {
			$crumbs[] = array( get_the_title( $id ), get_permalink( $id ) );
		}
	} elseif ( is_singular( 'post' ) && get_option( 'page_for_posts' ) ) {
		$posts    = (int) get_option( 'page_for_posts' );
		$crumbs[] = array( get_the_title( $posts ), get_permalink( $posts ) );
	}
	$items = array();
	foreach ( $crumbs as $c ) {
		$items[] = '<li class="ggds-breadcrumbs__item"><a class="ggds-breadcrumbs__link" href="' . esc_url( $c[1] ) . '">' . esc_html( $c[0] ) . '</a></li>';
	}
	return '<nav class="ggds-breadcrumbs" aria-label="Breadcrumb">
  <ol class="ggds-breadcrumbs__list">
    ' . implode( "\n    ", $items ) . '
  </ol>
</nav>';
}

/**
 * "Page last reviewed": when the page or post was last saved. People can see how current it is, and so can the
 * institution's content reviews (Volume III, B3.5 and B3.8). $post: 0 for the current one.
 */
function ggds_updated( int $post = 0 ): string {
	$day = (string) get_the_modified_date( 'Y-m-d', $post ?: null );
	if ( '' === $day ) {
		return '';
	}
	return sprintf(
		'<p class="ggds-page-meta">%s</p>',
		sprintf(
			/* translators: %s: the date the page was last reviewed, such as 3 March 2026. */
			esc_html__( 'Page last reviewed: %s', 'ggds' ),
			'<time datetime="' . esc_attr( $day ) . '">' . esc_html( (string) get_the_modified_date( 'j F Y', $post ?: null ) ) . '</time>'
		)
	);
}

/** The current page's title, as its <h1> says it. */
function ggds_page_title(): string {
	if ( is_search() ) {
		return 'Search';
	}
	if ( is_404() ) {
		return 'Page not found';
	}
	if ( is_home() ) {
		return single_post_title( '', false ) ?: 'News';
	}
	if ( is_singular() ) {
		return get_the_title();
	}
	return wp_strip_all_tags( get_the_archive_title() );
}

/** Pagination for archives and search: page numbers with the first, last and neighbours, keeping the search. */
function ggds_pagination( string $label = 'Pages' ): string {
	global $wp_query;
	$total = (int) $wp_query->max_num_pages;
	if ( $total < 2 ) {
		return '';
	}
	$page  = max( 1, (int) get_query_var( 'paged' ) );
	$link  = static fn( int $n ): string => esc_url( get_pagenum_link( $n ) );
	$items = array();
	if ( $page > 1 ) {
		$items[] = '<li><a class="ggds-pagination__link" href="' . $link( $page - 1 ) . '" rel="prev">Previous<span class="ggds-visually-hidden"> page</span></a></li>';
	}
	$last = 0;
	for ( $n = 1; $n <= $total; $n++ ) {
		if ( 1 === $n || $total === $n || abs( $n - $page ) <= 1 ) {
			if ( $last && $n - $last > 1 ) {
				$items[] = '<li class="ggds-pagination__ellipsis" aria-hidden="true">…</li>';
			}
			$items[] = '<li><a class="ggds-pagination__link" href="' . $link( $n ) . '" aria-label="Page ' . $n . '"' . ( $n === $page ? ' aria-current="page"' : '' ) . '>' . $n . '</a></li>';
			$last    = $n;
		}
	}
	if ( $page < $total ) {
		$items[] = '<li><a class="ggds-pagination__link" href="' . $link( $page + 1 ) . '" rel="next">Next<span class="ggds-visually-hidden"> page</span></a></li>';
	}
	return '<nav class="ggds-pagination" aria-label="' . esc_attr( $label ) . '">
  <ul class="ggds-pagination__list">
    ' . implode( "\n    ", $items ) . '
  </ul>
</nav>';
}
