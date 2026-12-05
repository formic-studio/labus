<?php
/**
 * Bieżąca pozycja w nawigacji nagłówka.
 *
 * @package Labus
 */

defined( 'ABSPATH' ) || exit;

/**
 * Wyłącza ponowne otwarcie bieżącej strony z menu nagłówka.
 *
 * @param string         $html    HTML elementu Bricks.
 * @param Bricks\Element $element Renderowany element.
 * @return string HTML elementu.
 */
function labus_disable_current_header_menu_link( $html, $element ) {
	if ( 'nav-menu' !== $element->name || bricks_is_builder_main() || bricks_is_builder_iframe() || bricks_is_builder_call() ) {
		return $html;
	}

	$tags = new WP_HTML_Tag_Processor( $html );
	if ( ! $tags->next_tag() || ! $tags->has_class( 'site-header-nav' ) ) {
		return $html;
	}

	while ( $tags->next_tag( 'a' ) ) {
		if ( 'page' === $tags->get_attribute( 'aria-current' ) ) {
			$tags->remove_attribute( 'href' );
			$tags->set_attribute( 'role', 'link' );
			$tags->set_attribute( 'aria-disabled', 'true' );
			$tags->set_attribute( 'tabindex', '-1' );
		}
	}

	return $tags->get_updated_html();
}
add_filter( 'bricks/frontend/render_element', 'labus_disable_current_header_menu_link', 10, 2 );
