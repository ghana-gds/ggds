<?php
/**
 * A post, such as news or a notice: breadcrumbs, title, its type and date, and its content.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;
get_header();
while ( have_posts() ) :
	the_post();
	$ggds_category = get_the_category();
	echo ggds_page_heading( get_the_title(), has_excerpt() ? (string) get_the_excerpt() : '', ggds_breadcrumbs() ); // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts
	?>
<div class="ggds-main ggds-container">
	<article>
		<p class="ggds-measure">
			<?php if ( $ggds_category ) : ?>
				<strong class="ggds-tag ggds-tag--info"><?php echo esc_html( $ggds_category[0]->name ); ?></strong>
			<?php endif; ?>
			Published <time datetime="<?php echo esc_attr( get_the_date( 'c' ) ); ?>"><?php echo esc_html( get_the_date( 'j F Y' ) ); ?></time>
		</p>
		<div class="ggds-prose"><?php the_content(); ?></div>
		<?php get_template_part( 'parts/updated' ); ?>
	</article>
</div>
	<?php
endwhile;
get_footer();
