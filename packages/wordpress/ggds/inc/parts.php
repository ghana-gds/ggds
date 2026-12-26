<?php
/**
 * GGDS page parts: the same markup as the GGDS documentation (docs/parts.mjs), @ggds/astro and ggds-django.
 * A test renders them in WordPress and compares them with the documentation's.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;

/** A GGDS line icon (the @ggds/icons set, copied into assets/icons.json), hidden from screen readers. */
function ggds_icon( string $name, string $cls = 'ggds-icon' ): string {
	static $icons = null;
	if ( null === $icons ) {
		$file  = get_template_directory() . '/assets/icons.json';
		$icons = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : array();
	}
	$path = $icons[ $name ] ?? ( $icons['services'] ?? '' );
	return '<svg class="' . esc_attr( $cls ) . '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' . $path . '</svg>';
}

/** A theme setting (Appearance > Customise > GGDS), with its default. */
function ggds_mod( string $key ) {
	$defaults = ggds_defaults();
	return get_theme_mod( 'ggds_' . $key, $defaults[ $key ] ?? '' );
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
	$ggds_host       = trim( (string) ggds_mod( 'official_host' ) );
	$ggds_short      = ggds_short_name();
	$ggds_here       = (string) wp_parse_url( home_url(), PHP_URL_HOST );
	$ggds_unofficial = '' === $ggds_host || strtolower( $ggds_host ) !== strtolower( $ggds_here );
	$ggds_register   = (string) ggds_mod( 'register_url' );
	$ggds_banner_txt = $ggds_unofficial
		? sprintf( 'This copy is not the official %s website', esc_html( $ggds_short ) )
		: 'An official website of the Government of Ghana';
	if ( '' === $ggds_host ) {
		$ggds_address = sprintf( 'The %s has not confirmed its official address yet.', esc_html( $ggds_short ) );
	} elseif ( $ggds_unofficial ) {
		$ggds_address = sprintf( 'The official %s website is <strong>%s</strong>.', esc_html( $ggds_short ), esc_html( $ggds_host ) );
	} else {
		$ggds_address = sprintf( 'The official address of this website is <strong>%s</strong>.', esc_html( $ggds_host ) );
	}
	ob_start();
	?>
<section class="ggds-banner<?php echo $ggds_unofficial ? ' ggds-banner--unofficial' : ''; ?>" aria-label="<?php esc_attr_e( 'Official government website', 'ggds' ); ?>">
  <details class="ggds-banner__details ggds-container">
    <summary class="ggds-banner__summary"><span class="ggds-banner__mark" aria-hidden="true"></span><?php if ( ! $ggds_unofficial ) : ?><span class="ggds-banner__short" aria-hidden="true"><?php esc_html_e( 'Official government website', 'ggds' ); ?></span><?php endif; ?><span class="ggds-banner__text"><?php echo $ggds_banner_txt; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped above ?></span> <span class="ggds-banner__toggle"><?php esc_html_e( 'How to tell', 'ggds' ); ?></span></summary>
    <div class="ggds-banner__content">
      <div class="ggds-banner__item"><p class="ggds-banner__heading"><?php esc_html_e( 'Check the address', 'ggds' ); ?></p><p><?php echo $ggds_address; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped above ?> Most government websites end in <strong>.gov.gh</strong>, but some official websites do not.<?php if ( '' !== $ggds_register ) : ?> You can check it in the <a href="<?php echo esc_url( $ggds_register ); ?>"><?php esc_html_e( 'register of official government websites', 'ggds' ); ?></a>.<?php endif; ?></p></div>
      <div class="ggds-banner__item"><p class="ggds-banner__heading"><?php esc_html_e( 'A padlock is not proof', 'ggds' ); ?></p><p>A padlock or <strong>https://</strong> before the address means your connection to the website is private. It does not show who runs the website.</p></div>
      <div class="ggds-banner__item"><p class="ggds-banner__heading"><?php esc_html_e( 'We will never ask for your PIN', 'ggds' ); ?></p><p><?php esc_html_e( 'Government officials will never ask for your PIN, password or mobile money code, by phone, by SMS or on a website.', 'ggds' ); ?></p></div>
    </div>
  </details>
</section>
	<?php
	return trim( (string) ob_get_clean() );
}

/** The institution's mark: its logo (Appearance > Customise > Site identity), the header's coat-of-arms mark, or its initials elsewhere until there is a logo. */
function ggds_mark( string $cls = 'ggds-header__logo' ): string {
	$logo_id = (int) get_theme_mod( 'custom_logo' );
	if ( $logo_id ) {
		$src = wp_get_attachment_image_url( $logo_id, 'medium' );
		if ( $src ) {
			return '<img class="' . esc_attr( $cls ) . '" src="' . esc_url( $src ) . '" alt="" width="44" height="44">';
		}
	}
	if ( 'ggds-header__logo' === $cls ) {
		return '<span class="ggds-header__mark" aria-hidden="true"></span>';
	}
	$initials = trim( (string) ggds_mod( 'initials' ) );
	return '<span class="ggds-header__monogram" aria-hidden="true">' . esc_html( '' !== $initials ? $initials : ggds_short_name() ) . '</span>';
}

/** Top-level items of a menu location, each with its children: [ [ 'label', 'href', 'description', 'children' ] ]. */
function ggds_menu( string $location ): array {
	$locations = get_nav_menu_locations();
	$menu      = (int) ( $locations[ $location ] ?? 0 );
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

/** The header: the coat-of-arms mark or logo, name, the main sections (menu "Main"), search panel and phone tray. */
function ggds_header(): string {
	$ggds_site_name   = get_bloginfo( 'name' );
	$ggds_logo_id     = (int) get_theme_mod( 'custom_logo' );
	$ggds_logo_src    = $ggds_logo_id ? wp_get_attachment_image_url( $ggds_logo_id, 'medium' ) : false;
	$ggds_variant     = (string) apply_filters( 'ggds_header_variant', (string) ggds_mod( 'header_variant' ) );
	$ggds_is_inst     = 'institution' === $ggds_variant;
	$ggds_is_service  = 'service' === $ggds_variant;
	$ggds_nav         = (array) apply_filters( 'ggds_header_nav', ggds_menu( 'primary' ) );
	$ggds_current     = ggds_current_section( $ggds_nav );
	$ggds_has_nav     = ! empty( $ggds_nav ) && ! $ggds_is_service;
	$ggds_placeholder = (string) ggds_mod( 'search_placeholder' );
	ob_start();
	?>
<header class="ggds-header<?php echo $ggds_is_inst ? ' ggds-header--institution' : ''; ?><?php echo $ggds_is_service ? ' ggds-header--service' : ''; ?>"<?php echo $ggds_is_inst ? ' data-ggds-scheme="dark"' : ''; ?>>
  <div class="ggds-container ggds-header__inner">
    <a class="ggds-header__identity" href="<?php echo esc_url( home_url( '/' ) ); ?>">
      <?php if ( $ggds_logo_src ) : ?>
        <img class="ggds-header__logo" src="<?php echo esc_url( $ggds_logo_src ); ?>" alt="" width="44" height="44">
      <?php else : ?>
        <span class="ggds-header__mark" aria-hidden="true"></span>
      <?php endif; ?>
      <span class="ggds-header__text">
        <span class="ggds-header__name<?php echo mb_strlen( $ggds_site_name ) > 45 ? ' ggds-header__name--long' : ''; ?>"><?php echo esc_html( $ggds_site_name ); ?></span>
        <span class="ggds-visually-hidden"><?php esc_html_e( ' – home', 'ggds' ); ?></span>
      </span>
    </a>
    <?php if ( $ggds_has_nav ) : ?>
    <nav class="ggds-header__nav" id="ggds-header-nav" aria-label="<?php esc_attr_e( 'Main', 'ggds' ); ?>">
      <ul class="ggds-header__list">
        <?php foreach ( array_values( $ggds_nav ) as $ggds_idx => $ggds_item ) :
          $ggds_label   = (string) ( $ggds_item['label'] ?? $ggds_item['text'] ?? '' );
          $ggds_href    = (string) ( $ggds_item['href'] ?? '#' );
          $ggds_is_cur  = ! empty( $ggds_item['current'] ) || ( '' !== $ggds_current && $ggds_href === $ggds_current );
          $ggds_panel   = $ggds_item['panel'] ?? null;
          if ( ! $ggds_panel && ! empty( $ggds_item['children'] ) && is_array( $ggds_item['children'] ) ) {
            $ggds_links = array();
            foreach ( $ggds_item['children'] as $ggds_child ) {
              $ggds_links[] = array(
                'text' => (string) ( $ggds_child['text'] ?? $ggds_child['label'] ?? '' ),
                'href' => (string) ( $ggds_child['href'] ?? '#' ),
                'hint' => (string) ( $ggds_child['hint'] ?? $ggds_child['description'] ?? '' ),
              );
            }
            $ggds_panel = array(
              'columns' => array(
                array(
                  'heading' => $ggds_label,
                  'links'   => $ggds_links,
                ),
              ),
              'allLink' => ( '' !== $ggds_href && '#' !== $ggds_href ) ? array( 'text' => $ggds_label, 'href' => $ggds_href ) : null,
            );
          }
          ?>
        <li class="ggds-header__item">
          <?php if ( is_array( $ggds_panel ) && ! empty( $ggds_panel['columns'] ) ) :
            $ggds_panel_id = 'ggds-header-nav-panel-' . (int) $ggds_idx;
            ?>
          <a class="ggds-header__link ggds-header__trigger" href="<?php echo esc_url( $ggds_href ); ?>" aria-controls="<?php echo esc_attr( $ggds_panel_id ); ?>"<?php echo $ggds_is_cur ? ' aria-current="page"' : ''; ?>><?php echo esc_html( $ggds_label ); ?></a>
          <div class="ggds-header__panel" id="<?php echo esc_attr( $ggds_panel_id ); ?>" hidden>
            <div class="ggds-header__drill-header">
              <button type="button" class="ggds-button ggds-button--quiet ggds-header__back"><?php esc_html_e( 'Back', 'ggds' ); ?></button>
              <p class="ggds-header__drill-title"><?php echo esc_html( $ggds_label ); ?></p>
            </div>
            <div class="ggds-container ggds-header__panel-inner">
              <div class="ggds-header__columns">
                <?php foreach ( array_values( (array) $ggds_panel['columns'] ) as $ggds_col_idx => $ggds_col ) :
                  $ggds_heading_id = 'ggds-header-nav-col-' . (int) $ggds_idx . '-' . (int) $ggds_col_idx;
                  ?>
                <div class="ggds-header__column">
                  <p class="ggds-header__column-heading" id="<?php echo esc_attr( $ggds_heading_id ); ?>"><?php echo esc_html( (string) ( $ggds_col['heading'] ?? '' ) ); ?></p>
                  <ul class="ggds-header__column-list" aria-labelledby="<?php echo esc_attr( $ggds_heading_id ); ?>">
                    <?php foreach ( (array) ( $ggds_col['links'] ?? array() ) as $ggds_lnk ) : ?>
                    <li><a class="ggds-header__panel-link" href="<?php echo esc_url( (string) ( $ggds_lnk['href'] ?? '#' ) ); ?>"><span class="ggds-header__panel-link-text"><?php echo esc_html( (string) ( $ggds_lnk['text'] ?? $ggds_lnk['label'] ?? '' ) ); ?></span><?php if ( ! empty( $ggds_lnk['hint'] ) ) : ?><span class="ggds-header__panel-hint"><?php echo esc_html( (string) $ggds_lnk['hint'] ); ?></span><?php endif; ?></a></li>
                    <?php endforeach; ?>
                  </ul>
                </div>
                <?php endforeach; ?>
              </div>
              <?php if ( ! empty( $ggds_panel['allLink']['href'] ) ) : ?>
              <a class="ggds-header__all-link" href="<?php echo esc_url( (string) $ggds_panel['allLink']['href'] ); ?>"><?php echo esc_html( (string) ( $ggds_panel['allLink']['text'] ?? '' ) ); ?></a>
              <?php endif; ?>
            </div>
          </div>
          <?php else : ?>
          <a class="ggds-header__link" href="<?php echo esc_url( $ggds_href ); ?>"<?php echo $ggds_is_cur ? ' aria-current="page"' : ''; ?>><?php echo esc_html( $ggds_label ); ?></a>
          <?php endif; ?>
        </li>
        <?php endforeach; ?>
      </ul>
    </nav>
    <?php endif; ?>
    <?php if ( ! $ggds_is_service || $ggds_has_nav ) : ?>
    <div class="ggds-header__actions">
      <?php if ( ! $ggds_is_service ) : ?>
      <a class="ggds-button ggds-button--icon ggds-header__search" href="<?php echo esc_url( home_url( '/?s=' ) ); ?>" aria-label="<?php esc_attr_e( 'Search', 'ggds' ); ?>" aria-controls="ggds-header-nav-search"></a>
      <?php endif; ?>
      <?php if ( $ggds_has_nav ) : ?>
      <button type="button" class="ggds-button ggds-button--quiet ggds-button--small ggds-header__menu-button" aria-controls="ggds-header-nav" aria-expanded="false" hidden><span class="ggds-header__menu-glyphs" aria-hidden="true"><span class="ggds-header__icon ggds-header__icon--menu"></span><span class="ggds-header__icon ggds-header__icon--close"></span></span><span class="ggds-header__menu-labels"><span class="ggds-header__menu-label ggds-header__menu-label--open"><?php esc_html_e( 'Menu', 'ggds' ); ?></span><span class="ggds-header__menu-label ggds-header__menu-label--close"><?php esc_html_e( 'Close', 'ggds' ); ?></span></span></button>
      <?php endif; ?>
    </div>
    <?php endif; ?>
  </div>
  <?php if ( ! $ggds_is_service ) : ?>
  <div class="ggds-header__search-panel" id="ggds-header-nav-search" hidden>
    <div class="ggds-container ggds-header__search-inner">
      <form class="ggds-search" action="<?php echo esc_url( home_url( '/' ) ); ?>" method="get" role="search">
        <label class="ggds-visually-hidden" for="ggds-header-nav-search-input"><?php esc_html_e( 'Search this website', 'ggds' ); ?></label>
        <?php echo ggds_icon( 'search', 'ggds-search__icon' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- static SVG from the pack. ?>
        <input class="ggds-search__input" id="ggds-header-nav-search-input" name="s" type="search"<?php echo '' !== $ggds_placeholder ? ' placeholder="' . esc_attr( $ggds_placeholder ) . '"' : ''; ?>>
        <button class="ggds-button ggds-search__button" type="submit"><?php esc_html_e( 'Search', 'ggds' ); ?></button>
      </form>
    </div>
  </div>
  <?php endif; ?>
</header>
	<?php
	return trim( (string) ob_get_clean() );
}

/** The homepage hero: question, the site's tagline as its one lead line, search, action links (menu "Common tasks") and the seal when one is set. */
function ggds_hero(): string {
	$lede  = (string) get_bloginfo( 'description' );
	$tasks = ggds_menu( 'tasks' );
	$list  = '';
	if ( $tasks ) {
		$links = array();
		foreach ( array_slice( $tasks, 0, 6 ) as $t ) {
			$links[] = '<li><a class="ggds-hero__link" href="' . esc_url( $t['href'] ) . '">' . esc_html( $t['label'] ) . '</a></li>';
		}
		$list = '
      <ul class="ggds-hero__links">
        ' . implode( "\n        ", $links ) . '
      </ul>';
	}
	$placeholder = (string) ggds_mod( 'search_placeholder' );
	$seal        = (string) ggds_mod( 'seal_url' );
	return '<section class="ggds-hero ggds-hero--home" aria-labelledby="hero-title">
  ' . ( '' !== $seal ? '<img class="ggds-hero__seal" src="' . esc_url( $seal ) . '" alt="" width="480" height="400">' : '' ) . '
  <div class="ggds-hero__inner">
    <div class="ggds-hero__body">
      <h1 class="ggds-hero__title" id="hero-title">' . esc_html( (string) ggds_mod( 'hero_title' ) ) . '</h1>' . ( '' !== $lede ? '
      <p class="ggds-hero__lede">' . esc_html( $lede ) . '</p>' : '' ) . '
      <form class="ggds-search" action="' . esc_url( home_url( '/' ) ) . '" method="get" role="search">
        <label class="ggds-visually-hidden" for="hero-q">Search this website</label>
        ' . ggds_icon( 'search', 'ggds-search__icon' ) . '
        <input class="ggds-search__input" id="hero-q" name="s" type="search" required minlength="2" enterkeyhint="search" autocomplete="off"' . ( '' !== $placeholder ? ' placeholder="' . esc_attr( $placeholder ) . '"' : '' ) . '>
        <button class="ggds-button ggds-search__button" type="submit">Search</button>
      </form>' . $list . '
    </div>
  </div>
</section>';
}

/** The page heading: the top of an inner page, with the page's <h1>, an optional lead and optional content above it (such as breadcrumbs). */
function ggds_page_heading( string $title, string $lede = '', string $before = '' ): string {
	return '<div class="ggds-page-heading">
  <div class="ggds-container">' . ( '' !== $before ? '
    ' . $before : '' ) . '
    <h1 class="ggds-page-heading__title">' . esc_html( $title ) . '</h1>' . ( '' !== $lede ? '
    <p class="ggds-page-heading__lede">' . esc_html( $lede ) . '</p>' : '' ) . '
  </div>
</div>';
}

/** The footer: the institution and its contact details, its sections (menu "Footer") and the bottom bar (menu "Footer links"). $service: one row of links and the institution's name, for service pages. */
function ggds_footer( bool $service = false ): string {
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
	if ( $service ) {
		return '<footer class="ggds-footer ggds-footer--service">
  <ul class="ggds-container ggds-footer__service">
    ' . implode( "\n    ", $bar ) . '
    <li class="ggds-footer__service-name">' . esc_html( $name ) . '</li>
  </ul>
</footer>';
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
		$url = ggds_sanitize_social_url( get_theme_mod( 'ggds_social_' . $key, '' ) );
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

/** Breadcrumbs: Home, then the page's parents (pages) or the posts page (posts), then the current page. */
function ggds_breadcrumbs(): string {
	if ( is_front_page() ) {
		return '';
	}
	$crumbs = array( array( 'Home', home_url( '/' ) ) );
	if ( is_page() ) {
		foreach ( array_reverse( get_post_ancestors( get_the_ID() ) ) as $id ) {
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
	$items[] = '<li class="ggds-breadcrumbs__item" aria-current="page">' . esc_html( ggds_page_title() ) . '</li>';
	return '<nav class="ggds-breadcrumbs" aria-label="Breadcrumb">
  <ol class="ggds-breadcrumbs__list">
    ' . implode( "\n    ", $items ) . '
  </ol>
</nav>';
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

/** Pagination for archives and search: page numbers with the first, last and neighbours, keeping the search. Phones show "Page 2 of 9" instead. */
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
		$items[] = '<li><a class="ggds-pagination__link ggds-pagination__link--prev" href="' . $link( $page - 1 ) . '" rel="prev">Previous<span class="ggds-visually-hidden"> page</span></a></li>';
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
	$items[] = '<li class="ggds-pagination__summary">Page ' . $page . ' of ' . $total . '</li>';
	if ( $page < $total ) {
		$items[] = '<li><a class="ggds-pagination__link ggds-pagination__link--next" href="' . $link( $page + 1 ) . '" rel="next">Next<span class="ggds-visually-hidden"> page</span></a></li>';
	}
	return '<nav class="ggds-pagination" aria-label="' . esc_attr( $label ) . '">
  <ul class="ggds-pagination__list">
    ' . implode( "\n    ", $items ) . '
  </ul>
</nav>';
}
