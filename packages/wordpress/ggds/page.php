<?php
/**
 * A page: breadcrumbs, its title and its content.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;
get_header();
while ( have_posts() ) :
	the_post();
	echo ggds_page_heading( get_the_title(), has_excerpt() ? (string) get_the_excerpt() : '', ggds_breadcrumbs() ); // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts
	?>
<div class="ggds-main ggds-container">
	<?php
	$ggds_children = get_pages( array( 'parent' => get_the_ID(), 'sort_column' => 'menu_order,post_title' ) );
	?>
	<div class="ggds-prose"><?php the_content(); ?></div>
	<?php
	if ( $ggds_children ) :
		?>
		<ul class="ggds-card-grid">
		<?php foreach ( $ggds_children as $ggds_child ) : ?>
			<li class="ggds-card"><h3 class="ggds-card__title"><a class="ggds-card__link" href="<?php echo esc_url( get_permalink( $ggds_child ) ); ?>"><?php echo esc_html( get_the_title( $ggds_child ) ); ?></a></h3><?php if ( has_excerpt( $ggds_child ) ) : ?><p class="ggds-card__body"><?php echo esc_html( get_the_excerpt( $ggds_child ) ); ?></p><?php endif; ?></li>
		<?php endforeach; ?>
		</ul>
		<?php
	endif;
	get_template_part( 'parts/updated' );
	?>
</div>
	<?php
endwhile;
get_footer();
