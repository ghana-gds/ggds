<?php
/**
 * The top of every page: skip link, official banner and header (with mega menu, search panel and phone tray).
 * <main> opens here and closes in footer.php.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;
?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="ggds-skip-link" href="#main"><?php esc_html_e( 'Skip to main content', 'ggds' ); ?></a>
<?php echo ggds_banner(); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- markup built and escaped in inc/parts.php. ?>
<?php echo ggds_header(); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- markup built and escaped in inc/parts.php. ?>
<main id="main" tabindex="-1">
