<?php
/**
 * The search form on the search page: the words, and which types of content to look in (Volume III, B2.5). The
 * filters are plain checkboxes sent with the form, so they work without JavaScript. None ticked looks in all of
 * them. inc/standards.php applies them.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;
$ggds_types  = ggds_search_types();
$ggds_chosen = ggds_search_chosen();
?>
<form action="<?php echo esc_url( home_url( '/' ) ); ?>" method="get" role="search">
	<div class="ggds-field">
		<label class="ggds-label" for="search-q"><?php esc_html_e( 'Search this website', 'ggds' ); ?></label>
		<input class="ggds-input ggds-input--width-long" id="search-q" name="s" type="search" value="<?php echo esc_attr( get_search_query() ); ?>" enterkeyhint="search">
	</div>
	<fieldset class="ggds-fieldset ggds-mt-4" aria-describedby="search-types-hint">
		<legend class="ggds-fieldset__legend"><?php esc_html_e( 'Look in', 'ggds' ); ?></legend>
		<p class="ggds-hint" id="search-types-hint"><?php esc_html_e( 'Select all that apply, or none to look everywhere', 'ggds' ); ?></p>
		<div class="ggds-choices ggds-choices--inline">
			<?php foreach ( $ggds_types as $ggds_slug => $ggds_name ) : ?>
				<div class="ggds-choice">
					<span class="ggds-choice__box"><input class="ggds-choice__input" id="search-type-<?php echo esc_attr( $ggds_slug ); ?>" name="post_type[]" type="checkbox" value="<?php echo esc_attr( $ggds_slug ); ?>"<?php checked( in_array( $ggds_slug, $ggds_chosen, true ) ); ?>></span>
					<label class="ggds-choice__label" for="search-type-<?php echo esc_attr( $ggds_slug ); ?>"><?php echo esc_html( $ggds_name ); ?></label>
				</div>
			<?php endforeach; ?>
		</div>
	</fieldset>
	<button class="ggds-button" type="submit"><?php esc_html_e( 'Search', 'ggds' ); ?></button>
</form>
