<?php
/**
 * Search: the form, how many results, the results, and help when there are none.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;
get_header();
global $wp_query;
$ggds_query = get_search_query();
// The types of content the search was narrowed to, in words: " in Pages and News".
$ggds_in = array_values( array_intersect_key( ggds_search_types(), array_flip( ggds_search_chosen() ) ) );
$ggds_in = $ggds_in ? ' ' . sprintf( /* translators: %s: types of content, such as "Pages and News". */ __( 'in %s', 'ggds' ), wp_sprintf( '%l', $ggds_in ) ) : '';
echo ggds_page_heading( __( 'Search', 'ggds' ), '', ggds_breadcrumbs() ); // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts
?>
<div class="ggds-main ggds-container">
<?php get_search_form(); ?>
<?php if ( '' !== $ggds_query ) : ?>
	<?php if ( have_posts() ) : ?>
		<p><strong><?php echo esc_html( sprintf( _n( '%s result', '%s results', (int) $wp_query->found_posts, 'ggds' ), number_format_i18n( (int) $wp_query->found_posts ) ) ); ?></strong> for <strong><?php echo esc_html( $ggds_query ); ?></strong><?php echo esc_html( $ggds_in ); ?></p>
		<?php
		get_template_part( 'parts/list' );
		echo ggds_pagination( 'Pages of results' ); // phpcs:ignore WordPress.Security.EscapeOutput
	else :
		?>
		<p>There are no results for <strong><?php echo esc_html( $ggds_query ); ?></strong><?php echo esc_html( $ggds_in ); ?>.</p>
		<h2>Try:</h2>
		<ul>
			<?php if ( '' !== $ggds_in ) : ?>
				<li>looking everywhere: untick the boxes under "Look in";</li>
			<?php endif; ?>
			<li>checking the spelling;</li>
			<li>fewer words, or other words that mean the same thing;</li>
			<li>the main sections in the menu at the top of the page.</li>
		</ul>
	<?php endif; ?>
<?php endif; ?>
</div>
<?php
get_footer();
