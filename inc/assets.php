<?php
/**
 * Rejestracja plików z buildu Vite.
 *
 * @package Labus
 */

defined( 'ABSPATH' ) || exit;

/**
 * Ładuje style na froncie i w canvasie, a moduł JS tylko na froncie.
 */
function labus_enqueue_assets() {
	if ( function_exists( 'bricks_is_builder_main' ) && bricks_is_builder_main() ) {
		return;
	}

	$dist_path     = get_stylesheet_directory() . '/dist/';
	$manifest_file = $dist_path . 'manifest.json';
	if ( ! is_readable( $manifest_file ) ) {
		return;
	}

	$manifest = wp_json_file_decode( $manifest_file, array( 'associative' => true ) );
	$entry    = $manifest['src/ts/main.ts'] ?? array();
	$dist_uri = get_stylesheet_directory_uri() . '/dist/';
	$style    = $entry['css'][0] ?? null;

	if ( is_string( $style ) && is_file( $dist_path . $style ) ) {
		wp_enqueue_style( 'labus-dystopian', 'https://use.typekit.net/boc5clz.css', array(), null );
		wp_enqueue_style( 'labus-frontend', $dist_uri . $style, array( 'bricks-frontend', 'labus-dystopian' ), null );
	}

	if ( function_exists( 'bricks_is_builder_iframe' ) && bricks_is_builder_iframe() ) {
		return;
	}

	$script = $entry['file'] ?? null;
	if ( is_string( $script ) && is_file( $dist_path . $script ) ) {
		wp_enqueue_script_module( '@labus/main', $dist_uri . $script, array(), null );
	}
}
add_action( 'wp_enqueue_scripts', 'labus_enqueue_assets', 20 );
