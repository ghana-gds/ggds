<?php
/**
 * Lists of posts: news, a category, an archive.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;
get_header();
echo ggds_page_heading( ggds_page_title(), '' ); // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts
?>
<div class="ggds-main ggds-container">
<?php echo ggds_breadcrumbs(); // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts ?>
<?php
if ( have_posts() ) :
	get_template_part( 'parts/list' );
	echo ggds_pagination(); // phpcs:ignore WordPress.Security.EscapeOutput
else :
	?>
	<p>There is nothing here yet.</p>
	<?php
endif;
?>
</div>
<?php
get_footer();
