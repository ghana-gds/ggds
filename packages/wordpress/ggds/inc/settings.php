<?php
/**
 * The institution's details: Appearance > Customise > GGDS. The site title is the institution's name and the
 * tagline its purpose, shown in the hero.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;

function ggds_defaults(): array {
	return array(
		'short_name'         => '',
		'initials'           => '',
		'country'            => 'Republic of Ghana',
		'theme'              => '',
		'header_variant'     => '',
		'official_host'      => '',
		'register_url'       => '',
		'hero_title'         => 'What do you need help with?',
		'search_placeholder' => '',
		'seal_url'           => '',
		'purpose'            => '',
		'address'            => '',
		'email'              => '',
		'phone'              => '',
		'contact_url'        => '',
	);
}

/**
 * The official social media accounts the footer can link to: key => [ name shown, example address ]. In this order
 * in the footer. Each is a theme setting, ggds_social_<key>.
 */
function ggds_social_accounts(): array {
	return array(
		'facebook'  => array( 'Facebook', 'https://www.facebook.com/…' ),
		'x'         => array( 'X', 'https://x.com/…' ),
		'linkedin'  => array( 'LinkedIn', 'https://www.linkedin.com/company/…' ),
		'tiktok'    => array( 'TikTok', 'https://www.tiktok.com/@…' ),
		'youtube'   => array( 'YouTube', 'https://www.youtube.com/@…' ),
		'instagram' => array( 'Instagram', 'https://www.instagram.com/…' ),
		'whatsapp'  => array( 'WhatsApp channel', 'https://whatsapp.com/channel/…' ),
	);
}

/**
 * The site-wide header styles: white (the default) or the institution's colour as a band, which is where a theme shows.
 * A service's pages choose the service header through the ggds_header_variant filter, not here.
 */
function ggds_header_variants(): array {
	return array(
		''            => 'White',
		'institution' => 'Institution colour',
	);
}

/** The ready-made institution themes shipped with GGDS: slug => name. */
function ggds_themes(): array {
	$file = get_template_directory() . '/assets/themes/themes.json';
	$data = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : array();
	$out  = array( '' => 'Default (government blue)' );
	foreach ( $data['themes'] ?? array() as $t ) {
		$out[ $t['slug'] ] = $t['name'];
	}
	return $out;
}

add_action(
	'customize_register',
	static function ( WP_Customize_Manager $wp_customize ) {
		$wp_customize->add_section( 'ggds', array( 'title' => 'GGDS', 'priority' => 30, 'description' => 'Your institution\'s details. The site title is its name.' ) );
		$fields = array(
			'short_name'         => array( 'Short name', 'text', 'Such as NCA. Used in the banner.' ),
			'initials'           => array( 'Initials for the badge', 'text', 'Shown until you add a logo (Site identity).' ),
			'country'            => array( 'Line under the name', 'text', '' ),
			'theme'              => array( 'Institution theme', 'select', 'Your institution\'s colour. It shows when the header style is "Institution colour".' ),
			'header_variant'     => array( 'Header style', 'select', 'White, or a band in your institution\'s colour.' ),
			'official_host'      => array( 'Official address', 'text', 'Such as nca.gov.gh. The banner says the site is official only when it is served from this address.' ),
			'register_url'       => array( 'Register of official websites', 'url', 'Where the banner tells people to check the address.' ),
			'hero_title'         => array( 'Homepage question', 'text', '' ),
			'search_placeholder' => array( 'Homepage search example', 'text', 'Such as: Search, for example: SIM registration' ),
			'seal_url'           => array( 'Homepage seal', 'url', 'The Ghana seal beside the homepage heading, such as https://example.gov.gh/seal.svg. Leave empty for no seal.' ),
			'purpose'            => array( 'Footer: what you do', 'text', '' ),
			'address'            => array( 'Footer: address', 'text', '' ),
			'email'              => array( 'Footer: email', 'email', '' ),
			'phone'              => array( 'Footer: phone', 'text', '' ),
			'contact_url'        => array( 'Footer: contact page', 'url', '' ),
		);
		foreach ( $fields as $key => [ $label, $type, $help ] ) {
			$sanitize = 'url' === $type ? 'esc_url_raw' : ( 'email' === $type ? 'sanitize_email' : 'sanitize_text_field' );
			if ( 'theme' === $key ) {
				$sanitize = static fn( $v ) => array_key_exists( $v, ggds_themes() ) ? $v : '';
			}
			if ( 'header_variant' === $key ) {
				$sanitize = static fn( $v ) => array_key_exists( $v, ggds_header_variants() ) ? $v : '';
			}
			$wp_customize->add_setting( 'ggds_' . $key, array( 'default' => ggds_defaults()[ $key ], 'sanitize_callback' => $sanitize ) );
			$control = array( 'label' => $label, 'section' => 'ggds', 'type' => $type, 'description' => $help );
			if ( 'select' === $type ) {
				$control['choices'] = 'header_variant' === $key ? ggds_header_variants() : ggds_themes();
			}
			$wp_customize->add_control( 'ggds_' . $key, $control );
		}

		// Official social media accounts, for the footer (Volume III, D1.4).
		$wp_customize->add_section(
			'ggds_social',
			array(
				'title'       => __( 'GGDS: official social media', 'ggds' ),
				'priority'    => 31,
				'description' => __( 'Only link accounts your institution has verified and recorded in its Digital Platform & Social Media Register.', 'ggds' ) . ' ' . __( 'They show in the footer, by name. Leave an account empty to leave it out.', 'ggds' ),
			)
		);
		foreach ( ggds_social_accounts() as $key => [ $name, $example ] ) {
			$wp_customize->add_setting( 'ggds_social_' . $key, array( 'default' => '', 'sanitize_callback' => 'ggds_sanitize_social_url' ) );
			$wp_customize->add_control(
				'ggds_social_' . $key,
				array(
					'label'       => $name,
					'section'     => 'ggds_social',
					'type'        => 'url',
					/* translators: %s: an example address, such as https://www.facebook.com/… */
					'description' => sprintf( __( 'Such as %s', 'ggds' ), $example ),
				)
			);
		}
	}
);

/** A social media account's address: https only, or nothing. */
function ggds_sanitize_social_url( $value ): string {
	$url = esc_url_raw( trim( (string) $value ), array( 'https' ) );
	return str_starts_with( $url, 'https://' ) ? $url : '';
}
