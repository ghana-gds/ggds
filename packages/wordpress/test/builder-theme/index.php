<?php // phpcs:ignoreFile -- a stand-in, for tests ?>
<!doctype html>
<html <?php language_attributes(); ?>>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><?php wp_head(); ?></head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<div class="section"><?php echo do_shortcode( '[ggds_banner]' ); ?></div>
<div class="section"><?php echo do_shortcode( '[ggds_header]' ); ?></div>
<main class="section" id="content"><div class="content">
<?php echo do_shortcode( '[ggds_breadcrumbs]' ); ?>
<?php while ( have_posts() ) : the_post(); ?>
<h1><?php the_title(); ?></h1>
<?php the_content(); ?>
<?php endwhile; ?>
<?php $ggds_test_list = new WP_Query( array( 'post_type' => 'post' ) ); // a list of news, after which the "current post" is another ?>
<ul><?php while ( $ggds_test_list->have_posts() ) : $ggds_test_list->the_post(); ?><li><?php the_title(); ?></li><?php endwhile; ?></ul>
<?php echo do_shortcode( '[ggds_reviewed]' ); ?>
<button type="button" id="more">Load more</button>
<div id="added"></div>
<template id="later"><div class="ggds-field ggds-character-count" data-ggds-module="character-count" data-ggds-max="500"><label class="ggds-field__label" for="later-text">Details</label><textarea class="ggds-field__input" id="later-text" aria-describedby="later-info"></textarea><p id="later-info" class="ggds-hint ggds-character-count__message">You can enter up to 500 characters</p></div></template>
</div></main>
<div class="section"><?php echo do_shortcode( '[ggds_footer]' ); ?></div>
<div class="section"><?php echo do_shortcode( '[ggds_tab_bar]' ); ?></div>
<?php wp_footer(); ?>
</body></html>
