<?php
/**
 * The search form on the search page: the words, and which types of content to look in (Volume III, B2.5). It is a
 * plain GET form: the filters are checkboxes sent with it, so they work without JavaScript, and none ticked looks in
 * all of them. inc/standards.php applies them. The search row is the GGDS search component.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;
$ggds_types       = ggds_search_types();
$ggds_chosen      = ggds_search_chosen();
$ggds_placeholder = (string) ggds_mod( 'search_placeholder' );
?>
<form role="search" action="<?php echo esc_url( home_url( '/' ) ); ?>" method="get">
	<div class="ggds-search">
		<label class="ggds-visually-hidden" for="search-q"><?php esc_html_e( 'Search this website', 'ggds' ); ?></label>
		<span class="ggds-search__icon" aria-hidden="true"></span>
		<input class="ggds-search__input" id="search-q" name="s" type="search" autocomplete="off" enterkeyhint="search"<?php echo '' !== $ggds_placeholder ? ' placeholder="' . esc_attr( $ggds_placeholder ) . '"' : ''; ?> value="<?php echo esc_attr( get_search_query() ); ?>">
		<button class="ggds-button ggds-search__button" type="submit"><?php esc_html_e( 'Search', 'ggds' ); ?></button>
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
</form>
