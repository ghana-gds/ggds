<?php
/**
 * Settings > GGDS: the institution's details, and how to add each part to a page.
 *
 * @package GGDS_Parts
 */

defined( 'ABSPATH' ) || exit;

const GGDS_PARTS_CAP = 'edit_theme_options'; // as for the same details in the GGDS theme (Appearance > Customise)

/** The details this screen asks for: the theme's, without its homepage's. */
function ggds_parts_fields(): array {
	$fields = array_diff_key( ggds_fields(), array( 'hero_title' => 1, 'search_placeholder' => 1 ) );
	$fields['initials'][2] = 'Shown in place of a logo until you add one.';
	$fields['theme'][2]    = 'Your institution\'s colour, in the header line and the footer.';
	return $fields;
}

add_action(
	'admin_menu',
	static function () {
		$hook = add_options_page( 'GGDS', 'GGDS', GGDS_PARTS_CAP, 'ggds-parts', 'ggds_parts_screen' );
		add_action(
			'admin_enqueue_scripts',
			static function ( string $screen ) use ( $hook ) {
				if ( $screen === $hook && ! GGDS_PARTS_IN_THEME ) {
					wp_enqueue_media();
					wp_enqueue_script( 'ggds-parts-admin', plugins_url( 'js/admin.js', GGDS_PARTS_FILE ), array( 'media-editor' ), (string) get_file_data( GGDS_PARTS_FILE, array( 'v' => 'Version' ) )['v'], true );
				}
			}
		);
	}
);

add_filter(
	'plugin_action_links_' . plugin_basename( GGDS_PARTS_FILE ),
	static fn( array $links ): array => array_merge( array( '<a href="' . esc_url( admin_url( 'options-general.php?page=ggds-parts' ) ) . '">Settings</a>' ), $links )
);

add_action(
	'admin_post_ggds_parts_save',
	static function () {
		if ( ! current_user_can( GGDS_PARTS_CAP ) || GGDS_PARTS_IN_THEME ) {
			wp_die( 'You may not change these settings.', '', array( 'response' => 403 ) );
		}
		check_admin_referer( 'ggds_parts_save' );
		$in  = (array) wp_unslash( $_POST['ggds'] ?? array() ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- each below
		// The GGDS theme's own settings that this screen does not ask for stay as they are.
		$set = (array) get_option( GGDS_PARTS_OPTION, array() );
		foreach ( array_keys( ggds_parts_fields() ) as $key ) {
			$set[ 'ggds_' . $key ] = ggds_sanitize_field( $key, $in[ $key ] ?? '' );
		}
		foreach ( array_keys( ggds_social_accounts() ) as $key ) {
			$value = $in[ 'social_' . $key ] ?? '';
			$set[ 'ggds_social_' . $key ] = ggds_sanitize_social_url( is_scalar( $value ) ? $value : '' );
		}
		$root               = $in['root'] ?? '';
		$set['ggds_root']   = in_array( $root, array( '10', '16' ), true ) ? $root : '';
		$logo               = absint( is_scalar( $in['logo'] ?? 0 ) ? $in['logo'] ?? 0 : 0 );
		$set['custom_logo'] = $logo && wp_attachment_is_image( $logo ) ? $logo : 0;
		update_option( GGDS_PARTS_OPTION, $set );
		wp_safe_redirect( admin_url( 'options-general.php?page=ggds-parts&saved=1' ) );
		exit;
	}
);

/** One row of the form. */
function ggds_parts_row( string $key, string $label, string $control, string $help = '' ): void {
	printf(
		'<tr><th scope="row"><label for="ggds-%1$s">%2$s</label></th><td>%3$s%4$s</td></tr>',
		esc_attr( $key ),
		esc_html( $label ),
		$control, // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts below
		'' !== $help ? '<p class="description" id="ggds-' . esc_attr( $key ) . '-help">' . esc_html( $help ) . '</p>' : ''
	);
}

/** A list to choose from. */
function ggds_parts_select( string $key, array $choices, string $value, bool $help ): string {
	$out = '';
	foreach ( $choices as $choice => $name ) {
		$out .= '<option value="' . esc_attr( (string) $choice ) . '"' . selected( $value, (string) $choice, false ) . '>' . esc_html( $name ) . '</option>';
	}
	return '<select id="ggds-' . esc_attr( $key ) . '" name="ggds[' . esc_attr( $key ) . ']"' . ( $help ? ' aria-describedby="ggds-' . esc_attr( $key ) . '-help"' : '' ) . '>' . $out . '</select>';
}

/** A text field. */
function ggds_parts_input( string $key, string $type, string $value, bool $help ): string {
	return '<input class="regular-text" id="ggds-' . esc_attr( $key ) . '" name="ggds[' . esc_attr( $key ) . ']" type="' . esc_attr( $type ) . '" value="' . esc_attr( $value ) . '"' . ( $help ? ' aria-describedby="ggds-' . esc_attr( $key ) . '-help"' : '' ) . '>';
}

/** The screen. */
function ggds_parts_screen(): void {
	echo '<div class="wrap"><h1>GGDS</h1>';
	if ( GGDS_PARTS_IN_THEME ) {
		echo '<div class="notice notice-info inline"><p>Your website uses the GGDS theme, which shows the banner, header and footer itself. Your details are in <a href="' . esc_url( admin_url( 'customize.php?autofocus[section]=ggds' ) ) . '">Appearance &gt; Customise &gt; GGDS</a>. You can deactivate GGDS Parts.</p></div></div>';
		return;
	}
	if ( isset( $_GET['saved'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification -- a message, nothing more
		echo '<div class="notice notice-success is-dismissible"><p>Saved.</p></div>';
	}
	?>
	<h2>Add the parts to your website</h2>
	<p>Put these in your theme's or page builder's header and footer templates: the blocks (search for "GGDS"), or the shortcodes, in your builder's shortcode element. Put the first four in full-width sections, with no space around them.</p>
	<table class="widefat striped" style="max-width:60rem">
		<thead><tr><th scope="col">Part</th><th scope="col">Shortcode</th><th scope="col">What it is</th></tr></thead>
		<tbody>
		<?php foreach ( ggds_parts_list() as [ $shortcode, $title, $description ] ) : ?>
			<tr><th scope="row"><?php echo esc_html( ucfirst( substr( $title, 5 ) ) ); ?></th><td><code>[<?php echo esc_html( $shortcode ); ?>]</code></td><td><?php echo esc_html( $description ); ?></td></tr>
		<?php endforeach; ?>
		</tbody>
	</table>
	<p>For an icon beside words that say the same: <code>[ggds_icon name="search"]</code>. <a href="https://ghana-gds.github.io/ggds/icons.html">See the icons and their names</a>.</p>
	<p>Your menus: <a href="<?php echo esc_url( admin_url( 'nav-menus.php?action=locations' ) ); ?>">choose one for each GGDS place</a>.</p>

	<form action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" method="post" novalidate><?php // an address on this website, such as /contact/, is fine ?>
		<input type="hidden" name="action" value="ggds_parts_save">
		<?php wp_nonce_field( 'ggds_parts_save' ); ?>
		<h2>Your institution</h2>
		<p>Your institution's name is the site title, in <a href="<?php echo esc_url( admin_url( 'options-general.php' ) ); ?>">Settings &gt; General</a>.</p>
		<table class="form-table" role="presentation">
		<?php
		$logo = (int) ( ( (array) get_option( GGDS_PARTS_OPTION, array() ) )['custom_logo'] ?? 0 );
		$src  = $logo ? (string) wp_get_attachment_image_url( $logo, 'medium' ) : '';
		echo '<tr><th scope="row">Logo</th><td><input type="hidden" id="ggds-logo" name="ggds[logo]" value="' . esc_attr( (string) $logo ) . '">
			<p><img id="ggds-logo-image" src="' . esc_url( $src ) . '" alt="The logo you chose" height="48"' . ( $src ? '' : ' style="display:none"' ) . '></p>
			<p><button type="button" class="button" id="ggds-logo-choose" style="display:none">Choose a logo</button> <button type="button" class="button" id="ggds-logo-remove" style="display:none">Remove the logo</button></p>
			<p class="description">Your approved logo. Without one here, your theme\'s logo is used, if it has one.</p></td></tr>';
		foreach ( ggds_parts_fields() as $key => [ $label, $type, $help ] ) {
			$value = (string) ggds_mod( $key );
			ggds_parts_row( $key, $label, 'select' === $type ? ggds_parts_select( $key, ggds_themes(), $value, '' !== $help ) : ggds_parts_input( $key, $type, $value, '' !== $help ), $help );
		}
		?>
		</table>
		<h2>Official social media</h2>
		<p>Only link accounts your institution has verified and recorded in its Digital Platform &amp; Social Media Register. They show in the footer, by name. Leave an account empty to leave it out.</p>
		<table class="form-table" role="presentation">
		<?php
		foreach ( ggds_social_accounts() as $key => [ $name, $example ] ) {
			ggds_parts_row( 'social_' . $key, $name, ggds_parts_input( 'social_' . $key, 'url', (string) ggds_stored( 'ggds_social_' . $key ), true ), 'Such as ' . $example );
		}
		?>
		</table>
		<h2>Text size</h2>
		<table class="form-table" role="presentation">
		<?php
		ggds_parts_row(
			'root',
			'Your website\'s base text size',
			ggds_parts_select( 'root', array( '' => 'Choose for me', '16' => '16px, as most websites', '10' => '10px, as Bricks' ), (string) ggds_stored( 'ggds_root' ), true ),
			'If GGDS\'s text is far too small or far too big on your website, choose the other one.'
		);
		?>
		</table>
		<?php submit_button( 'Save' ); ?>
	</form>
	</div>
	<?php
}
