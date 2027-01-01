<?php
/**
 * Appearance > Customise > GGDS: the institution's details (inc/settings.php), for the GGDS theme.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'customize_register',
	static function ( WP_Customize_Manager $wp_customize ) {
		$wp_customize->add_section( 'ggds', array( 'title' => 'GGDS', 'priority' => 30, 'description' => 'Your institution\'s details. The site title is its name, and the tagline says what it does.' ) );
		foreach ( ggds_fields() as $key => [ $label, $type, $help ] ) {
			$wp_customize->add_setting( 'ggds_' . $key, array( 'default' => ggds_defaults()[ $key ], 'sanitize_callback' => static fn( $v ) => ggds_sanitize_field( $key, $v ) ) );
			$control = array( 'label' => $label, 'section' => 'ggds', 'type' => $type, 'description' => $help );
			if ( 'select' === $type ) {
				$control['choices'] = ggds_themes();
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
