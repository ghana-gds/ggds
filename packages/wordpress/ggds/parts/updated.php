<?php
/**
 * "Page last reviewed", at the end of every page and post: when it was last saved. People can see how current a
 * page is, and so can the institution's content reviews (Volume III, B3.5 and B3.8). The same date is in the
 * page's head as dcterms.modified (inc/standards.php).
 *
 * @package GGDS
 */

defined( 'ABSPATH' ) || exit;
echo ggds_updated(); // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts
