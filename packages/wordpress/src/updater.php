<?php
/**
 * Updates from GGDS's own releases on GitHub, for the GGDS theme, GGDS Switch and GGDS Parts. Each declares
 * "Update URI: https://github.com/ghana-gds/ggds", so WordPress asks this code, and never WordPress.org, whether a
 * newer version exists: a plugin or theme there with the same name can never replace GGDS.
 *
 * - The newest release is read from GitHub once every 12 hours (once an hour after a failure).
 * - Before installing, the zip is checked against the release's SHA256SUMS. A zip that does not match is refused.
 * - A patch release (0.6.1 after 0.6.0) installs by itself, like WordPress's own security releases. A minor or major
 *   release (0.7.0) can contain changes you need to make (the changelog lists them), so it is offered in
 *   Dashboard > Updates and installed only when someone chooses to, or when automatic updates were turned on for it.
 *
 * In wp-config.php:
 *   define( 'GGDS_AUTO_UPDATE', false );  offer updates, never install them by themselves
 *   define( 'GGDS_UPDATES', false );      never ask GitHub (a website with no internet access, or updated by hand)
 *
 * This file is packages/wordpress/src/updater.php, copied into the theme and the plugin by packages/wordpress/build.mjs.
 * Change it there.
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;

if ( ! class_exists( 'GGDS_Updater' ) ) {
	/**
	 * Offers, verifies and allows automatic installation of GGDS releases.
	 */
	final class GGDS_Updater {
		const TRANSIENT = 'ggds_update_release';
		const API       = 'https://api.github.com/repos/ghana-gds/ggds/releases/latest';
		const HOME      = 'https://github.com/ghana-gds/ggds';

		/**
		 * What is registered: 'plugin' => array( 'ggds-switch/ggds-switch.php' => 'ggds-switch' ), 'theme' => array( 'ggds' => 'ggds-wordpress' ).
		 *
		 * @var array<string, array<string, string>>
		 */
		private static $items = array(
			'plugin' => array(),
			'theme'  => array(),
		);

		/** @var bool */
		private static $hooked = false;

		/**
		 * Register a plugin or theme for updates.
		 *
		 * @param string $type  'plugin' or 'theme'.
		 * @param string $id    The plugin's file (folder/file.php) or the theme's folder.
		 * @param string $asset The release zip's name without the version: ggds-switch or ggds-wordpress.
		 */
		public static function register( $type, $id, $asset ) {
			if ( defined( 'GGDS_UPDATES' ) && ! GGDS_UPDATES ) {
				return;
			}
			self::$items[ $type ][ $id ] = $asset;
			if ( self::$hooked ) {
				return;
			}
			self::$hooked = true;
			add_filter( 'update_plugins_github.com', array( __CLASS__, 'offer_plugin' ), 10, 3 );
			add_filter( 'update_themes_github.com', array( __CLASS__, 'offer_theme' ), 10, 3 );
			add_filter( 'upgrader_pre_download', array( __CLASS__, 'download' ), 10, 2 );
			add_filter( 'auto_update_plugin', array( __CLASS__, 'auto_plugin' ), 10, 2 );
			add_filter( 'auto_update_theme', array( __CLASS__, 'auto_theme' ), 10, 2 );
		}

		/**
		 * The newest release: version, assets (name => URL) and page, or null when GitHub cannot be reached.
		 *
		 * @return array{version: string, assets: array<string, string>, url: string}|null
		 */
		public static function release() {
			$cached = get_transient( self::TRANSIENT );
			if ( is_array( $cached ) ) {
				return $cached['version'] ? $cached : null;
			}
			$api      = defined( 'GGDS_UPDATE_API' ) ? GGDS_UPDATE_API : self::API;
			$response = wp_remote_get(
				$api,
				array(
					'timeout' => 10,
					'headers' => array( 'Accept' => 'application/vnd.github+json' ),
				)
			);
			$body     = is_wp_error( $response ) || 200 !== wp_remote_retrieve_response_code( $response ) ? null : json_decode( wp_remote_retrieve_body( $response ), true );
			$version  = is_array( $body ) && isset( $body['tag_name'] ) ? ltrim( (string) $body['tag_name'], 'v' ) : '';
			if ( ! preg_match( '/^\d+\.\d+\.\d+$/', $version ) ) {
				set_transient( self::TRANSIENT, array( 'version' => '' ), HOUR_IN_SECONDS );
				return null;
			}
			$assets = array();
			foreach ( (array) ( $body['assets'] ?? array() ) as $asset ) {
				if ( isset( $asset['name'], $asset['browser_download_url'] ) ) {
					$assets[ (string) $asset['name'] ] = esc_url_raw( (string) $asset['browser_download_url'] );
				}
			}
			$release = array(
				'version' => $version,
				'assets'  => $assets,
				'url'     => esc_url_raw( (string) ( $body['html_url'] ?? self::HOME . '/releases' ) ),
			);
			set_transient( self::TRANSIENT, $release, 12 * HOUR_IN_SECONDS );
			return $release;
		}

		/**
		 * The release's zip for an asset name, or '' when the release does not have it.
		 *
		 * @param array  $release From release().
		 * @param string $asset   ggds-switch or ggds-wordpress.
		 */
		private static function package( $release, $asset ) {
			return $release['assets'][ "{$asset}-{$release['version']}.zip" ] ?? '';
		}

		/**
		 * WordPress's question for a plugin with Update URI github.com.
		 *
		 * @param array|false $update      An answer from an earlier filter.
		 * @param array       $plugin_data The plugin's headers.
		 * @param string      $file        The plugin's file.
		 * @return array|false
		 */
		public static function offer_plugin( $update, $plugin_data, $file ) {
			if ( $update || ! isset( self::$items['plugin'][ $file ] ) || ! self::ours( $plugin_data['UpdateURI'] ?? '' ) ) {
				return $update;
			}
			$release = self::release();
			$package = $release ? self::package( $release, self::$items['plugin'][ $file ] ) : '';
			if ( ! $package ) {
				return $update;
			}
			return array(
				'id'           => self::HOME,
				'slug'         => dirname( $file ),
				'plugin'       => $file,
				'version'      => $release['version'],
				'url'          => $release['url'],
				'package'      => $package,
				'requires_php' => $plugin_data['RequiresPHP'] ?? '',
			);
		}

		/**
		 * WordPress's question for a theme with Update URI github.com.
		 *
		 * @param array|false $update     An answer from an earlier filter.
		 * @param array       $theme_data The theme's headers.
		 * @param string      $stylesheet The theme's folder.
		 * @return array|false
		 */
		public static function offer_theme( $update, $theme_data, $stylesheet ) {
			if ( $update || ! isset( self::$items['theme'][ $stylesheet ] ) || ! self::ours( $theme_data['UpdateURI'] ?? '' ) ) {
				return $update;
			}
			$release = self::release();
			$package = $release ? self::package( $release, self::$items['theme'][ $stylesheet ] ) : '';
			if ( ! $package ) {
				return $update;
			}
			return array(
				'id'      => self::HOME,
				'theme'   => $stylesheet,
				'version' => $release['version'],
				'url'     => $release['url'],
				'package' => $package,
			);
		}

		/**
		 * Whether an Update URI is GGDS's.
		 *
		 * @param string $uri The Update URI header.
		 */
		private static function ours( $uri ) {
			return untrailingslashit( (string) $uri ) === self::HOME;
		}

		/**
		 * Download a GGDS zip and check it against the release's SHA256SUMS before WordPress unpacks it. Any other
		 * download is left to WordPress.
		 *
		 * @param bool|string|WP_Error $reply   An answer from an earlier filter.
		 * @param string               $package The URL WordPress is about to download.
		 * @return bool|string|WP_Error The checked file, an error, or $reply for a download that is not GGDS's.
		 */
		public static function download( $reply, $package ) {
			if ( false !== $reply ) {
				return $reply;
			}
			$release = self::release();
			$name    = $release ? array_search( $package, $release['assets'], true ) : false;
			if ( false === $name || ! preg_match( '/^ggds-(switch|wordpress)-\d+\.\d+\.\d+\.zip$/', $name ) ) {
				return $reply;
			}
			$sums = isset( $release['assets']['SHA256SUMS'] ) ? wp_remote_get( $release['assets']['SHA256SUMS'], array( 'timeout' => 30 ) ) : null;
			if ( ! $sums || is_wp_error( $sums ) || 200 !== wp_remote_retrieve_response_code( $sums ) ) {
				return new WP_Error( 'ggds_no_checksums', 'GGDS: the release’s SHA256SUMS could not be downloaded, so the update was not installed.' );
			}
			$expected = '';
			foreach ( preg_split( '/\R/', wp_remote_retrieve_body( $sums ) ) as $line ) {
				if ( preg_match( '/^([0-9a-f]{64}) [ *](.+)$/', trim( $line ), $m ) && $m[2] === $name ) {
					$expected = $m[1];
				}
			}
			if ( ! $expected ) {
				return new WP_Error( 'ggds_no_checksum', "GGDS: {$name} is not in the release’s SHA256SUMS, so the update was not installed." );
			}
			$file = wp_tempnam( $name );
			$got  = wp_remote_get(
				$package,
				array(
					'timeout'  => 300,
					'stream'   => true,
					'filename' => $file,
				)
			);
			if ( is_wp_error( $got ) || 200 !== wp_remote_retrieve_response_code( $got ) ) {
				wp_delete_file( $file );
				return new WP_Error( 'ggds_download_failed', "GGDS: {$name} could not be downloaded." );
			}
			if ( ! hash_equals( $expected, (string) hash_file( 'sha256', $file ) ) ) {
				wp_delete_file( $file );
				return new WP_Error( 'ggds_checksum_mismatch', "GGDS: {$name} does not match the release’s SHA256SUMS, so it was not installed. Download it again later, or report it: " . self::HOME . '/issues' );
			}
			return $file;
		}

		/**
		 * Whether to install an update by itself: a patch release, yes; anything else, as the administrator chose.
		 *
		 * @param bool|null $update  The administrator's choice.
		 * @param string    $current The installed version.
		 * @param string    $next    The offered version.
		 */
		private static function auto( $update, $current, $next ) {
			if ( defined( 'GGDS_AUTO_UPDATE' ) && ! GGDS_AUTO_UPDATE ) {
				return false;
			}
			$a = explode( '.', (string) $current );
			$b = explode( '.', (string) $next );
			$patch = count( $a ) === 3 && count( $b ) === 3 && $a[0] === $b[0] && $a[1] === $b[1] && version_compare( $next, $current, '>' );
			return $patch ? true : $update;
		}

		/**
		 * The auto_update_plugin filter.
		 *
		 * @param bool|null $update The administrator's choice.
		 * @param object    $item   The update.
		 */
		public static function auto_plugin( $update, $item ) {
			$file = $item->plugin ?? '';
			if ( ! isset( self::$items['plugin'][ $file ] ) ) {
				return $update;
			}
			if ( ! function_exists( 'get_plugin_data' ) ) {
				require_once ABSPATH . 'wp-admin/includes/plugin.php';
			}
			$current = get_plugin_data( WP_PLUGIN_DIR . '/' . $file, false, false )['Version'] ?? '';
			return self::auto( $update, $current, $item->new_version ?? '' );
		}

		/**
		 * The auto_update_theme filter.
		 *
		 * @param bool|null $update The administrator's choice.
		 * @param object    $item   The update.
		 */
		public static function auto_theme( $update, $item ) {
			$stylesheet = $item->theme ?? '';
			if ( ! isset( self::$items['theme'][ $stylesheet ] ) ) {
				return $update;
			}
			return self::auto( $update, wp_get_theme( $stylesheet )->get( 'Version' ), $item->new_version ?? '' );
		}
	}
}
