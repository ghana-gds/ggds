<?php
/**
 * Security: a check of the website against the Implementation Standards for government websites (Volume III,
 * 2026), and the few fixes that are safe to make for a person, each of which can be undone.
 *
 * The check reads and changes nothing (ggds_security_report()). It covers what Volume III asks of a hardened
 * deployment (B2.1), of access control and two-step verification (F2.1, F2.3, F2.4) and of the quarterly security
 * review (F3.3): XML-RPC, the file editor, default and inactive accounts, administrators, two-step verification,
 * updates, unsupported versions, unused plugins and themes, error display, user enumeration and activity logs.
 *
 * The safe fixes (ggds_security_fix()) turn off XML-RPC, turn off the file editor and stop people finding
 * usernames. Each is a setting of this plugin, kept in one option, so undo turns it back on. Plugins, themes and
 * accounts are never deactivated or deleted here: the check lists them for a person to act on.
 *
 * The software record (ggds_security_software()) lists WordPress, PHP, the database, every theme and plugin, their
 * versions and whether an update is waiting: the record of material software components B2.1 asks for.
 *
 * GGDS > Security (inc/security-admin.php) and `wp ggds-switch security` (inc/security-cli.php) use these.
 *
 * @package GGDS_Switch
 */

defined( 'ABSPATH' ) || exit;

const GGDS_SECURITY_OPTION = 'ggds_switch_security';
const GGDS_SECURITY_LOG    = 'ggds_switch_security_log';
const GGDS_SECURITY_LOGIN  = 'ggds_switch_last_login';
const GGDS_SECURITY_SINCE  = 'ggds_switch_logins_since';
const GGDS_SECURITY_CAP    = 'manage_options';

/** The safe fixes: key => [ what it does, what it did, what undo puts back ]. */
function ggds_security_fixes(): array {
	return array(
		'xmlrpc'      => array( 'Turn off XML-RPC', 'XML-RPC is turned off', 'XML-RPC' ),
		'file_edit'   => array( 'Turn off the file editor in the dashboard', 'the file editor is turned off', 'the file editor' ),
		'enumeration' => array( 'Stop people finding usernames from ?author= addresses and the public users list', 'usernames are hidden', 'the ways to find usernames' ),
	);
}

/** Whether a safe fix is turned on. */
function ggds_security_on( string $fix ): bool {
	return in_array( $fix, (array) get_option( GGDS_SECURITY_OPTION, array() ), true );
}

/*
 * The fixes themselves, while they are turned on.
 */

// The file editor (Appearance > Theme File Editor, Plugins > Plugin File Editor). WordPress reads the constant
// whenever it checks who may edit files, so defining it here is the same as defining it in wp-config.php. A value
// already set in wp-config.php always wins. The filter lets a site's own code decide instead.
if ( ! defined( 'DISALLOW_FILE_EDIT' ) && apply_filters( 'ggds_switch_disallow_file_edit', ggds_security_on( 'file_edit' ) ) ) {
	define( 'DISALLOW_FILE_EDIT', true );
	define( 'GGDS_SWITCH_FILE_EDIT_OFF', true );
}

if ( ggds_security_on( 'xmlrpc' ) ) {
	// XML-RPC answers nothing: no logins, no pingbacks, and no "this website has XML-RPC" in its pages and headers.
	add_filter( 'xmlrpc_enabled', '__return_false' );
	add_filter( 'xmlrpc_methods', static fn() => array() );
	add_filter(
		'wp_headers',
		static function ( array $headers ): array {
			unset( $headers['X-Pingback'] );
			return $headers;
		}
	);
	remove_action( 'wp_head', 'rsd_link' );
	add_action(
		'plugins_loaded',
		static function () {
			if ( defined( 'XMLRPC_REQUEST' ) && XMLRPC_REQUEST ) {
				status_header( 403 );
				header( 'Content-Type: text/plain; charset=utf-8' );
				echo 'XML-RPC is turned off on this website.';
				exit;
			}
		},
		0
	);
}

if ( ggds_security_on( 'enumeration' ) ) {
	// ?author=1 would send people to /author/<username>/, so anyone could list the usernames one by one. It is
	// "page not found" instead. Author pages found by their address still work.
	add_filter(
		'request',
		static function ( array $vars ): array {
			// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- only whether it is there
			if ( ! is_admin() && isset( $_GET['author'] ) ) {
				unset( $vars['author'] );
				$vars['error'] = '404';
			}
			return $vars;
		}
	);
	// The public list of users in the REST API, for people who are not logged in. The editor still has it.
	add_filter(
		'rest_endpoints',
		static function ( array $endpoints ): array {
			if ( ! is_user_logged_in() ) {
				foreach ( array_keys( $endpoints ) as $route ) {
					if ( str_starts_with( (string) $route, '/wp/v2/users' ) ) {
						unset( $endpoints[ $route ] );
					}
				}
			}
			return $endpoints;
		}
	);
	// The users sitemap (wp-sitemap-users-1.xml) lists them too.
	add_filter( 'wp_sitemaps_add_provider', static fn( $provider, $name ) => 'users' === $name ? false : $provider, 10, 2 );
}

/*
 * Logins: when each person last logged in, so the check can find administrators who no longer use their account.
 */

add_action(
	'wp_login',
	static function ( $login, $user ) {
		if ( $user instanceof WP_User ) {
			update_user_meta( $user->ID, GGDS_SECURITY_LOGIN, time() );
		}
	},
	10,
	2
);

// When recording started: before then, nobody's last login is known.
add_action(
	'init',
	static function () {
		if ( false === get_option( GGDS_SECURITY_SINCE ) ) {
			add_option( GGDS_SECURITY_SINCE, time() );
		}
	}
);

/*
 * The check.
 */

/** A dated day in words, such as 3 March 2026. */
function ggds_security_day( int $time ): string {
	return wp_date( 'j F Y', $time );
}

/** One line of the report. */
function ggds_security_item( string $id, string $status, string $title, string $found, string $todo, string $clause, array $list = array(), bool $fixable = false ): array {
	return array(
		'id'      => $id,
		'status'  => $status,
		'title'   => $title,
		'found'   => $found,
		'list'    => array_values( $list ),
		'todo'    => $todo,
		'clause'  => $clause,
		'fixable' => $fixable,
	);
}

/** The administrators: WP_User objects. */
function ggds_security_admins(): array {
	return get_users( array( 'role' => 'administrator', 'orderby' => 'login' ) );
}

/** An account in words: "kofi (Kofi Mensah)". */
function ggds_security_who( WP_User $user ): string {
	return $user->display_name && $user->display_name !== $user->user_login ? sprintf( '%s (%s)', $user->user_login, $user->display_name ) : $user->user_login;
}

/** Two-step verification plugins: folder => name. */
function ggds_security_two_step_plugins(): array {
	return array(
		'two-factor'                          => 'Two Factor',
		'wordfence'                           => 'Wordfence',
		'wordfence-login-security'            => 'Wordfence Login Security',
		'miniorange-2-factor-authentication'  => 'miniOrange 2-Factor Authentication',
		'wp-2fa'                              => 'WP 2FA',
		'two-factor-authentication'           => 'Two Factor Authentication',
		'two-factor-authentication-premium'   => 'Two Factor Authentication (Premium)',
		'google-authenticator'                => 'Google Authenticator',
		'all-in-one-wp-security-and-firewall' => 'All-In-One Security',
		'better-wp-security'                  => 'Solid Security',
		'ithemes-security-pro'                => 'Solid Security Pro',
		'wp-simple-firewall'                  => 'Shield Security',
		'duo-wordpress'                       => 'Duo Two-Factor Authentication',
		'rublon'                              => 'Rublon',
	);
}

/**
 * The active two-step plugins that say who uses them: name => a function that takes a WP_User, or null when the plugin
 * is not loaded or is a version that does not say.
 */
function ggds_security_two_step_readers(): array {
	$active    = array_flip( ggds_security_active_of( ggds_security_two_step_plugins() ) );
	$wordfence = null;
	if ( class_exists( '\WordfenceLS\Controller_Users' ) && method_exists( '\WordfenceLS\Controller_Users', 'shared' ) && method_exists( '\WordfenceLS\Controller_Users', 'has_2fa_active' ) ) {
		$wordfence = static fn( WP_User $user ): bool => (bool) \WordfenceLS\Controller_Users::shared()->has_2fa_active( $user );
	}
	$two_factor = null;
	if ( class_exists( 'Two_Factor_Core' ) && method_exists( 'Two_Factor_Core', 'is_user_using_two_factor' ) ) {
		$two_factor = static fn( WP_User $user ): bool => (bool) Two_Factor_Core::is_user_using_two_factor( $user->ID );
	}
	return array_intersect_key(
		array(
			'Two Factor'               => $two_factor,
			'Wordfence'                => $wordfence,
			'Wordfence Login Security' => $wordfence,
			'WP 2FA'                   => static fn( WP_User $user ): bool => (bool) get_user_meta( $user->ID, 'wp_2fa_enabled_methods', true ),
		),
		$active
	);
}

/** Activity log plugins: folder => name. */
function ggds_security_log_plugins(): array {
	return array(
		'wp-security-audit-log' => 'WP Activity Log',
		'simple-history'        => 'Simple History',
		'stream'                => 'Stream',
		'aryo-activity-log'     => 'Activity Log',
		'wordfence'             => 'Wordfence',
	);
}

/** The active plugins: basename => folder (or file, for a plugin that is one file). */
function ggds_security_active_plugins(): array {
	$active = (array) get_option( 'active_plugins', array() );
	if ( is_multisite() ) {
		$active = array_merge( $active, array_keys( (array) get_site_option( 'active_sitewide_plugins', array() ) ) );
	}
	$out = array();
	foreach ( $active as $basename ) {
		$out[ (string) $basename ] = strtok( (string) $basename, '/' );
	}
	return $out;
}

/** Which of these plugins (folder => name) are active: their names. */
function ggds_security_active_of( array $plugins ): array {
	return array_values( array_intersect_key( $plugins, array_flip( ggds_security_active_plugins() ) ) );
}

/** PHP branches and the day each one stops getting security fixes (php.net/supported-versions). */
function ggds_security_php_end(): array {
	return array(
		'7.4' => '2022-11-28',
		'8.0' => '2023-11-26',
		'8.1' => '2025-12-31',
		'8.2' => '2026-12-31',
		'8.3' => '2027-12-31',
		'8.4' => '2028-12-31',
		'8.5' => '2029-12-31',
	);
}

/** Whether the public users list in the REST API answers someone who is not logged in. */
function ggds_security_users_public(): bool {
	$user = get_current_user_id();
	wp_set_current_user( 0 );
	$response = rest_do_request( new WP_REST_Request( 'GET', '/wp/v2/users' ) );
	wp_set_current_user( $user );
	return 200 === $response->get_status();
}

/** The check: a list of items, each pass, warn or fail, with what was found, what to do and the Volume III clause. */
function ggds_security_report(): array {
	require_once ABSPATH . 'wp-admin/includes/plugin.php';
	require_once ABSPATH . 'wp-admin/includes/update.php';
	$items = array();

	// XML-RPC.
	if ( ggds_security_on( 'xmlrpc' ) ) {
		$items[] = ggds_security_item( 'xmlrpc', 'pass', 'XML-RPC', 'Turned off by GGDS Switch.', '', 'B2.1, F3.3' );
	} elseif ( ! apply_filters( 'xmlrpc_enabled', true ) ) {
		$items[] = ggds_security_item( 'xmlrpc', 'pass', 'XML-RPC', 'Logins over XML-RPC are turned off by another plugin or the website\'s own code.', '', 'B2.1, F3.3' );
	} else {
		$items[] = ggds_security_item( 'xmlrpc', 'warn', 'XML-RPC', 'XML-RPC is on. It is an old way for apps to post to WordPress, and a common way to try passwords.', 'Turn it off, unless an app your institution uses needs it. "Fix what can be fixed safely" does this.', 'B2.1, F3.3', array(), true );
	}

	// The file editor.
	if ( defined( 'GGDS_SWITCH_FILE_EDIT_OFF' ) ) {
		$items[] = ggds_security_item( 'file_edit', 'pass', 'File editor in the dashboard', 'Turned off by GGDS Switch.', '', 'B2.1, F2.1' );
	} elseif ( ( defined( 'DISALLOW_FILE_EDIT' ) && DISALLOW_FILE_EDIT ) || ( defined( 'DISALLOW_FILE_MODS' ) && DISALLOW_FILE_MODS ) ) {
		$items[] = ggds_security_item( 'file_edit', 'pass', 'File editor in the dashboard', 'Turned off in wp-config.php.', '', 'B2.1, F2.1' );
	} elseif ( defined( 'DISALLOW_FILE_EDIT' ) ) {
		$items[] = ggds_security_item( 'file_edit', 'fail', 'File editor in the dashboard', 'On. wp-config.php sets DISALLOW_FILE_EDIT to false, so GGDS Switch cannot turn it off.', 'Ask whoever manages the server to change the line in wp-config.php to: define( \'DISALLOW_FILE_EDIT\', true );', 'B2.1, F2.1' );
	} else {
		$items[] = ggds_security_item( 'file_edit', 'fail', 'File editor in the dashboard', 'On. Anyone who gets into an administrator account can change the website\'s code from the dashboard.', 'Turn it off. "Fix what can be fixed safely" does this. Changes to code should go through your developers and be tested first.', 'B2.1, F2.1', array(), true );
	}

	// Default account names.
	$default = array_filter( array_map( static fn( $login ) => get_user_by( 'login', $login ), array( 'admin', 'administrator' ) ) );
	if ( $default ) {
		$items[] = ggds_security_item( 'default_accounts', 'fail', 'Accounts with a default name', 'An account is called "admin" or "administrator": the first names anyone trying passwords will use.', 'Create a new account with the person\'s own name, give them the same role, then delete this one in Users and give its content to the new account. WordPress cannot rename an account.', 'B2.1', array_map( 'ggds_security_who', $default ) );
	} else {
		$items[] = ggds_security_item( 'default_accounts', 'pass', 'Accounts with a default name', 'No account is called "admin" or "administrator".', '', 'B2.1' );
	}

	// Administrators.
	$admins = ggds_security_admins();
	$names  = array_map( 'ggds_security_who', $admins );
	if ( count( $admins ) > 3 ) {
		$items[] = ggds_security_item( 'admins', 'warn', 'Administrators', sprintf( '%d administrators.', count( $admins ) ), 'Keep administrator accounts to the few people who must have them. Give everyone else the Editor or Author role, in Users.', 'F2.1, F3.3', $names );
	} else {
		$items[] = ggds_security_item( 'admins', 'pass', 'Administrators', sprintf( 1 === count( $admins ) ? '%d administrator. Check that this person still needs it.' : '%d administrators. Check that each one still needs it.', count( $admins ) ), '', 'F2.1, F3.3', $names );
	}

	// Administrators who have not logged in for 90 days.
	$since    = (int) get_option( GGDS_SECURITY_SINCE, time() );
	$cutoff   = time() - 90 * DAY_IN_SECONDS;
	$inactive = array();
	$unknown  = array();
	foreach ( $admins as $admin ) {
		$last = (int) get_user_meta( $admin->ID, GGDS_SECURITY_LOGIN, true );
		if ( $last && $last < $cutoff ) {
			$inactive[] = sprintf( '%s: last logged in %s', ggds_security_who( $admin ), ggds_security_day( $last ) );
		} elseif ( ! $last && $since < $cutoff ) {
			$inactive[] = sprintf( '%s: has not logged in since %s', ggds_security_who( $admin ), ggds_security_day( $since ) );
		} elseif ( ! $last ) {
			$unknown[] = sprintf( '%s: not known yet', ggds_security_who( $admin ) );
		}
	}
	if ( $inactive ) {
		$items[] = ggds_security_item( 'inactive_admins', 'warn', 'Administrators who have not logged in for 90 days', sprintf( 1 === count( $inactive ) ? '%d administrator has not logged in for 90 days or more.' : '%d administrators have not logged in for 90 days or more.', count( $inactive ) ), 'Ask whether they still need the account. If not, delete it in Users (giving its content to someone else), or change its role.', 'F3.3', array_merge( $inactive, $unknown ) );
	} elseif ( $unknown ) {
		$items[] = ggds_security_item( 'inactive_admins', 'pass', 'Administrators who have not logged in for 90 days', sprintf( 'Not known yet for everyone: GGDS Switch has recorded logins since %s. Check again after 90 days.', ggds_security_day( $since ) ), '', 'F3.3', $unknown );
	} else {
		$items[] = ggds_security_item( 'inactive_admins', 'pass', 'Administrators who have not logged in for 90 days', 'Every administrator has logged in within the last 90 days.', '', 'F3.3' );
	}

	// Two-step verification.
	$two_step = ggds_security_active_of( ggds_security_two_step_plugins() );
	if ( ! $two_step ) {
		$items[] = ggds_security_item( 'two_step', 'fail', 'Two-step verification for administrators', 'No two-step verification plugin is active.', 'Administrators must use two-step verification (Volume III B2.1, F2.4). Install the Two Factor plugin from WordPress.org and turn it on for every administrator', 'B2.1, F2.3, F2.4' );
	} else {
		// Who uses it, from the plugins that say. Pass only when every administrator is known to: a security plugin
		// being active does not mean anybody has turned its two-step verification on.
		$readers = array_filter( ggds_security_two_step_readers(), static fn( $uses ) => is_callable( $uses ) );
		$unread  = array_values( array_diff( $two_step, array_keys( $readers ) ) );
		$without = array_filter( $admins, static fn( $admin ) => ! array_filter( $readers, static fn( $uses ) => $uses( $admin ) ) );
		$names   = implode( ', ', $two_step );
		$are     = 1 === count( $two_step ) ? 'is' : 'are';
		if ( ! $without ) {
			$items[] = ggds_security_item( 'two_step', 'pass', 'Two-step verification for administrators', sprintf( '%s %s active, and every administrator has turned it on.', $names, $are ), '', 'B2.1, F2.3, F2.4' );
		} elseif ( $unread ) {
			$items[] = ggds_security_item( 'two_step', 'warn', 'Two-step verification for administrators', sprintf( '%s %s active, but GGDS Switch cannot confirm that these administrators have turned two-step verification on.', $names, $are ), sprintf( 'Check in the settings of %s that two-step verification is on, and that each of them uses it. Record what you found in your review.', implode( ', ', $unread ) ), 'B2.1, F2.3, F2.4', array_map( 'ggds_security_who', $without ) );
		} else {
			$items[] = ggds_security_item( 'two_step', 'fail', 'Two-step verification for administrators', sprintf( 1 === count( $without ) ? '%s %s active, but %d administrator has not turned it on.' : '%s %s active, but %d administrators have not turned it on.', $names, $are, count( $without ) ), 'Each of them turns it on in their own profile (with Two Factor: Users > Profile > Two-Factor Options). Until they do, their account is protected by a password alone.', 'B2.1, F2.3, F2.4', array_map( 'ggds_security_who', $without ) );
		}
	}

	// Updates waiting for plugins and themes.
	$plugin_updates = get_site_transient( 'update_plugins' );
	$theme_updates  = get_site_transient( 'update_themes' );
	if ( ! is_object( $plugin_updates ) || ! isset( $plugin_updates->last_checked ) || ! is_object( $theme_updates ) || ! isset( $theme_updates->last_checked ) ) {
		$items[] = ggds_security_item( 'updates', 'warn', 'Updates for plugins and themes', 'WordPress has not checked for updates yet.', 'Open Dashboard > Updates and press "Check again", then look at this again.', 'B2.1, F3.3' );
	} else {
		$plugins = get_plugins();
		$waiting = array();
		foreach ( (array) ( $plugin_updates->response ?? array() ) as $basename => $update ) {
			$waiting[] = sprintf( '%s: update to %s', trim( ( $plugins[ $basename ]['Name'] ?? $basename ) . ' ' . ( $plugins[ $basename ]['Version'] ?? '' ) ), $update->new_version ?? '?' );
		}
		foreach ( (array) ( $theme_updates->response ?? array() ) as $stylesheet => $update ) {
			$theme     = wp_get_theme( (string) $stylesheet );
			$waiting[] = sprintf( '%s theme %s: update to %s', $theme->exists() ? $theme->get( 'Name' ) : $stylesheet, $theme->get( 'Version' ), $update['new_version'] ?? '?' );
		}
		if ( $waiting ) {
			$items[] = ggds_security_item( 'updates', 'fail', 'Updates for plugins and themes', sprintf( 1 === count( $waiting ) ? '%d update is waiting.' : '%d updates are waiting.', count( $waiting ) ), 'Apply them in Dashboard > Updates, on a test copy of the website first if you have one. Security updates should go on within days.', 'B2.1, F3.3', $waiting );
		} else {
			$items[] = ggds_security_item( 'updates', 'pass', 'Updates for plugins and themes', sprintf( 'Up to date when WordPress last checked, %s.', ggds_security_day( (int) $plugin_updates->last_checked ) ), '', 'B2.1, F3.3' );
		}
	}

	// WordPress itself.
	$wp_version = get_bloginfo( 'version' );
	$core       = get_core_updates();
	$offer      = null;
	foreach ( is_array( $core ) ? $core : array() as $candidate ) {
		if ( 'upgrade' === ( $candidate->response ?? '' ) ) {
			$offer = $candidate;
			break;
		}
	}
	if ( false === $core || ! is_array( $core ) ) {
		$items[] = ggds_security_item( 'wordpress', 'warn', 'WordPress version', sprintf( 'WordPress %s. WordPress has not checked for a newer version yet.', $wp_version ), 'Open Dashboard > Updates and press "Check again", then look at this again.', 'B2.1, F3.3' );
	} elseif ( $offer ) {
		$branch  = implode( '.', array_slice( explode( '.', $wp_version ), 0, 2 ) );
		$current = implode( '.', array_slice( explode( '.', (string) $offer->current ), 0, 2 ) );
		$found   = $branch === $current ? sprintf( 'WordPress %s. Version %s, with security and other fixes, is waiting.', $wp_version, $offer->current ) : sprintf( 'WordPress %s is out of support: only the latest version, %s, gets security fixes.', $wp_version, $offer->current );
		$items[] = ggds_security_item( 'wordpress', 'fail', 'WordPress version', $found, sprintf( 'Update to WordPress %s in Dashboard > Updates.', $offer->current ), 'B2.1, F3.3' );
	} else {
		$items[] = ggds_security_item( 'wordpress', 'pass', 'WordPress version', sprintf( 'WordPress %s, the latest version.', $wp_version ), '', 'B2.1, F3.3' );
	}

	// PHP.
	$php = PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION;
	$end = ggds_security_php_end()[ $php ] ?? ( version_compare( $php, '7.4', '<' ) ? '2019-01-01' : '' );
	if ( '' !== $end && strtotime( $end . ' 23:59:59 UTC' ) < time() ) {
		$items[] = ggds_security_item( 'php', 'fail', 'PHP version', sprintf( 'PHP %s has been out of support since %s: it gets no security fixes.', PHP_VERSION, ggds_security_day( (int) strtotime( $end ) ) ), 'Ask your host to move the website to a supported PHP version (see php.net/supported-versions). Test the website on it first.', 'B2.1, F3.3' );
	} elseif ( '' !== $end && strtotime( $end ) < time() + 180 * DAY_IN_SECONDS ) {
		$items[] = ggds_security_item( 'php', 'warn', 'PHP version', sprintf( 'PHP %s stops getting security fixes on %s.', PHP_VERSION, ggds_security_day( (int) strtotime( $end ) ) ), 'Plan the move to a newer PHP version with your host now.', 'B2.1, F3.3' );
	} else {
		$items[] = ggds_security_item( 'php', 'pass', 'PHP version', sprintf( 'PHP %s, which gets security fixes.', PHP_VERSION ), '', 'B2.1, F3.3' );
	}

	// Plugins and themes installed but not in use.
	$active          = ggds_security_active_plugins();
	$unused_plugins  = array();
	foreach ( get_plugins() as $basename => $data ) {
		if ( ! isset( $active[ $basename ] ) ) {
			$unused_plugins[] = trim( $data['Name'] . ' ' . $data['Version'] ) . ' (plugin)';
		}
	}
	$unused_themes = array();
	foreach ( wp_get_themes() as $stylesheet => $theme ) {
		if ( ! in_array( $stylesheet, array( get_stylesheet(), get_template() ), true ) ) {
			$unused_themes[] = trim( $theme->get( 'Name' ) . ' ' . $theme->get( 'Version' ) ) . ' (theme)';
		}
	}
	$unused = array_merge( $unused_plugins, $unused_themes );
	if ( $unused ) {
		$items[] = ggds_security_item( 'unused', 'warn', 'Plugins and themes not in use', sprintf( '%s installed but not in use. Their code is still on the server, and can still have holes in it.', ggds_security_count_words( count( $unused_plugins ), count( $unused_themes ) ) ), 'Delete the ones you do not need, in Plugins and Appearance > Themes. GGDS Switch never deletes them for you.', 'B2.1', $unused );
	} else {
		$items[] = ggds_security_item( 'unused', 'pass', 'Plugins and themes not in use', 'Every plugin and theme installed is in use.', '', 'B2.1' );
	}

	// Errors shown to visitors.
	if ( defined( 'WP_DEBUG' ) && WP_DEBUG && ( ! defined( 'WP_DEBUG_DISPLAY' ) || WP_DEBUG_DISPLAY ) ) {
		$items[] = ggds_security_item( 'debug', 'fail', 'Errors shown on pages', 'WP_DEBUG is on and errors are shown on pages, where they can give away file paths and code.', 'In wp-config.php, set WP_DEBUG to false on the live website, or set WP_DEBUG_DISPLAY to false and WP_DEBUG_LOG to true to keep errors in a log instead.', 'B2.1' );
	} else {
		$items[] = ggds_security_item( 'debug', 'pass', 'Errors shown on pages', 'WordPress does not show errors on pages.', '', 'B2.1' );
	}

	// Finding usernames.
	if ( ggds_security_on( 'enumeration' ) ) {
		$items[] = ggds_security_item( 'enumeration', 'pass', 'Finding usernames', 'Blocked by GGDS Switch: ?author= addresses answer "page not found", and the public users list is closed to people who are not logged in.', '', 'B2.1, F3.3' );
	} else {
		$open = array( 'Addresses such as /?author=1 lead to /author/<username>/, unless another plugin blocks them.' );
		if ( ggds_security_users_public() ) {
			$open[] = 'The public users list (/wp-json/wp/v2/users) answers people who are not logged in.';
		}
		$items[] = ggds_security_item( 'enumeration', 'warn', 'Finding usernames', 'Anyone can find the usernames of people who publish on this website: half of what they need to try passwords.', 'Block it. "Fix what can be fixed safely" does this.', 'B2.1, F3.3', $open, true );
	}

	// An activity log.
	$logs = ggds_security_active_of( ggds_security_log_plugins() );
	if ( $logs ) {
		$items[] = ggds_security_item( 'logging', 'pass', 'Activity log', sprintf( '%s records what people do in the dashboard.', implode( ', ', $logs ) ), '', 'F3.3' );
	} else {
		$items[] = ggds_security_item( 'logging', 'warn', 'Activity log', 'Nothing records who logs in and what they change. GGDS Switch records only when each person last logged in.', 'Install an activity log plugin, such as Simple History or WP Activity Log, so the quarterly review can see who changed what.', 'F3.3' );
	}

	return $items;
}

/** "2 plugins and 1 theme are", "1 plugin is". */
function ggds_security_count_words( int $plugins, int $themes ): string {
	$parts = array();
	if ( $plugins ) {
		$parts[] = sprintf( 1 === $plugins ? '%d plugin' : '%d plugins', $plugins );
	}
	if ( $themes ) {
		$parts[] = sprintf( 1 === $themes ? '%d theme' : '%d themes', $themes );
	}
	return implode( ' and ', $parts ) . ( 1 === $plugins + $themes ? ' is' : ' are' );
}

/** How many items are pass, warn and fail. */
function ggds_security_counts( array $items ): array {
	$counts = array( 'fail' => 0, 'warn' => 0, 'pass' => 0 );
	foreach ( $items as $item ) {
		++$counts[ $item['status'] ];
	}
	return $counts;
}

/*
 * The safe fixes, and their undo.
 */

/** The fixes that can be made now: key => [ what it does, what it did, what undo puts back ]. */
function ggds_security_fixable(): array {
	$keys = array();
	foreach ( ggds_security_report() as $item ) {
		if ( $item['fixable'] ) {
			$keys[] = $item['id'];
		}
	}
	return array_intersect_key( ggds_security_fixes(), array_flip( $keys ) );
}

/** Changes recorded for undo, newest first. */
function ggds_security_log(): array {
	return array_values( (array) get_option( GGDS_SECURITY_LOG, array() ) );
}

/** Make the safe fixes that are not made yet. Returns the change recorded for undo, or a WP_Error. */
function ggds_security_fix() {
	$fixes = array_keys( ggds_security_fixable() );
	if ( ! $fixes ) {
		return new WP_Error( 'ggds_security_nothing', 'There is nothing GGDS Switch can fix safely: what is left needs a person.' );
	}
	update_option( GGDS_SECURITY_OPTION, array_values( array_unique( array_merge( (array) get_option( GGDS_SECURITY_OPTION, array() ), $fixes ) ) ) );
	$user  = wp_get_current_user();
	$batch = array(
		'id'     => wp_generate_password( 8, false, false ),
		'when'   => time(),
		'who'    => $user->exists() ? $user->user_login : 'WP-CLI',
		'fixes'  => $fixes,
		'undone' => null,
	);
	$log = ggds_security_log();
	array_unshift( $log, $batch );
	update_option( GGDS_SECURITY_LOG, array_slice( $log, 0, 20 ), false );
	return $batch;
}

/** Undo a change: its fixes are turned off again. $id is from the log; '' is the latest one not undone. */
function ggds_security_undo( string $id = '' ) {
	$log = ggds_security_log();
	foreach ( $log as $i => $batch ) {
		if ( ( '' === $id && ! $batch['undone'] ) || ( '' !== $id && $batch['id'] === $id ) ) {
			if ( $batch['undone'] ) {
				return new WP_Error( 'ggds_security_undone', 'That change has already been undone.' );
			}
			update_option( GGDS_SECURITY_OPTION, array_values( array_diff( (array) get_option( GGDS_SECURITY_OPTION, array() ), $batch['fixes'] ) ) );
			$user                  = wp_get_current_user();
			$log[ $i ]['undone'] = array( 'when' => time(), 'who' => $user->exists() ? $user->user_login : 'WP-CLI' );
			update_option( GGDS_SECURITY_LOG, $log, false );
			return $log[ $i ];
		}
	}
	return new WP_Error( 'ggds_security_no_change', 'There is no change to undo.' );
}

/** A change in words: "XML-RPC is turned off and the file editor is turned off" ($part 1), or what undo puts back ($part 2). */
function ggds_security_summary( array $batch, int $part = 1 ): string {
	return wp_sprintf( '%l', array_map( static fn( $fix ) => ggds_security_fixes()[ $fix ][ $part ] ?? $fix, (array) $batch['fixes'] ) );
}

/*
 * The software record.
 */

/** Every material software component: rows of [ component, type, version, in use, update ]. */
function ggds_security_software(): array {
	require_once ABSPATH . 'wp-admin/includes/plugin.php';
	require_once ABSPATH . 'wp-admin/includes/update.php';
	global $wpdb;
	$plugin_updates = get_site_transient( 'update_plugins' );
	$theme_updates  = get_site_transient( 'update_themes' );
	$checked        = is_object( $plugin_updates ) && isset( $plugin_updates->last_checked );
	$core_offer     = '';
	foreach ( (array) get_core_updates() as $offer ) {
		if ( is_object( $offer ) && 'upgrade' === ( $offer->response ?? '' ) ) {
			$core_offer = (string) $offer->current;
			break;
		}
	}
	$rows   = array();
	$rows[] = array( 'WordPress', 'core', get_bloginfo( 'version' ), 'yes', $core_offer ? $core_offer : ( $checked ? 'none' : 'not checked' ) );
	$rows[] = array( 'PHP', 'server', PHP_VERSION, 'yes', '' );
	$rows[] = array( 'Database server', 'server', (string) $wpdb->db_server_info(), 'yes', '' );
	foreach ( wp_get_themes() as $stylesheet => $theme ) {
		$update = (array) ( is_object( $theme_updates ) ? ( $theme_updates->response[ $stylesheet ] ?? array() ) : array() );
		$rows[] = array( (string) $theme->get( 'Name' ), 'theme', (string) $theme->get( 'Version' ), in_array( $stylesheet, array( get_stylesheet(), get_template() ), true ) ? 'yes' : 'no', $update ? (string) ( $update['new_version'] ?? '' ) : ( $checked ? 'none' : 'not checked' ) );
	}
	$active = ggds_security_active_plugins();
	foreach ( get_plugins() as $basename => $data ) {
		$update = is_object( $plugin_updates ) ? ( $plugin_updates->response[ $basename ] ?? null ) : null;
		$rows[] = array( (string) $data['Name'], 'plugin', (string) $data['Version'], isset( $active[ $basename ] ) ? 'yes' : 'no', $update ? (string) ( $update->new_version ?? '' ) : ( $checked ? 'none' : 'not checked' ) );
	}
	foreach ( get_mu_plugins() as $data ) {
		$rows[] = array( (string) $data['Name'], 'must-use plugin', (string) $data['Version'], 'yes', '' );
	}
	return $rows;
}

/** The software record as CSV, headings first. */
function ggds_security_software_csv(): string {
	$out = fopen( 'php://temp', 'r+' );
	fputcsv( $out, array( 'Component', 'Type', 'Version', 'In use', 'Update available' ), ',', '"', '\\' );
	foreach ( ggds_security_software() as $row ) {
		// A spreadsheet would run a value that starts with = + - or @ as a formula.
		fputcsv( $out, array_map( static fn( $v ) => preg_match( '/^[=+\-@]/', (string) $v ) ? "'" . $v : (string) $v, $row ), ',', '"', '\\' );
	}
	rewind( $out );
	$csv = (string) stream_get_contents( $out );
	fclose( $out );
	return $csv;
}
