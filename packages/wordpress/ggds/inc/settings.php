<?php
/**
 * The institution's details: which there are, and what each may hold. The site title is the institution's name and
 * the tagline its purpose, shown in the hero. People set them in Appearance > Customise > GGDS with the GGDS theme
 * (inc/customize.php), and in Settings > GGDS with the GGDS Parts plugin, which carries a copy of this file.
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
		'official_host'      => '',
		'register_url'       => '',
		'hero_title'         => 'What do you need help with?',
		'search_placeholder' => '',
		'purpose'            => '',
		'address'            => '',
		'email'              => '',
		'phone'              => '',
		'contact_url'        => '',
	);
}

/** Each detail: key => [ label, kind of field, help ]. */
function ggds_fields(): array {
	return array(
		'short_name'         => array( 'Short name', 'text', 'Such as NCA. Used in the banner.' ),
		'initials'           => array( 'Initials for the badge', 'text', 'Shown until you add a logo (Site identity).' ),
		'country'            => array( 'Line under the name', 'text', '' ),
		'theme'              => array( 'Institution theme', 'select', 'Your institution\'s colour, in the header line, hero and footer.' ),
		'official_host'      => array( 'Official address', 'text', 'Such as nca.gov.gh. The banner says the site is official only when it is served from this address.' ),
		'register_url'       => array( 'Register of official websites', 'url', 'Where the banner tells people to check the address.' ),
		'hero_title'         => array( 'Homepage question', 'text', '' ),
		'search_placeholder' => array( 'Homepage search example', 'text', 'Such as: Search, for example: SIM registration' ),
		'purpose'            => array( 'Footer: what you do', 'text', '' ),
		'address'            => array( 'Footer: address', 'text', '' ),
		'email'              => array( 'Footer: email', 'email', '' ),
		'phone'              => array( 'Footer: phone', 'text', '' ),
		'contact_url'        => array( 'Footer: contact page', 'url', '' ),
	);
}

/** A detail's value, kept to what its kind of field may hold. */
function ggds_sanitize_field( string $key, $value ): string {
	$value = is_scalar( $value ) ? (string) $value : '';
	if ( 'theme' === $key ) {
		return array_key_exists( $value, ggds_themes() ) ? $value : '';
	}
	$type = ggds_fields()[ $key ][1] ?? 'text';
	return 'url' === $type ? esc_url_raw( $value ) : ( 'email' === $type ? sanitize_email( $value ) : sanitize_text_field( $value ) );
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

/** The ready-made institution themes shipped with GGDS: slug => name. */
function ggds_themes(): array {
	$file = ggds_dir() . '/assets/themes/themes.json';
	$data = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : array();
	$out  = array( '' => 'Default (government blue)' );
	foreach ( $data['themes'] ?? array() as $t ) {
		$out[ $t['slug'] ] = $t['name'];
	}
	return $out;
}

/** A social media account's address: https only, or nothing. */
function ggds_sanitize_social_url( $value ): string {
	$url = esc_url_raw( trim( (string) $value ), array( 'https' ) );
	return str_starts_with( $url, 'https://' ) ? $url : '';
}
