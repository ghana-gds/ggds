<?php
// Another theme's menu place with the same name as the GGDS theme's: GGDS Parts must not use it.
add_action( 'after_setup_theme', static function () {
	add_theme_support( 'title-tag' );
	register_nav_menus( array( 'primary' => 'Main menu' ) );
} );
add_action( 'wp_enqueue_scripts', static function () {
	wp_enqueue_style( 'builder', get_stylesheet_uri(), array(), '1' );
	wp_enqueue_script( 'builder', get_template_directory_uri() . '/more.js', array(), '1', true );
} );
