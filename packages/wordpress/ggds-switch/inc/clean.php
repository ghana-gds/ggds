<?php
/**
 * The content cleaner: turns what a page builder or a heavy theme left in a page into plain, accessible content
 * that GGDS styles: headings, paragraphs, lists, links, images, tables, quotes and embedded videos.
 *
 * It works on what visitors see. Page-builder shortcodes and blocks are rendered first (with the builder's own
 * code, while it is still installed), then the result is cleaned: wrappers are taken away, inline styles, colours,
 * classes and scripts are removed, headings are put in order, and lazy-loaded images get their real address.
 * Nothing that carries meaning is thrown away silently: whatever needs a person to look at it is noted.
 *
 * @package GGDS_Switch
 */

defined( 'ABSPATH' ) || exit;

const GGDS_SWITCH_BUTTON_NOTE = 'A button that went nowhere is now ordinary text. If people need it, make it a link to where it should go; if not, delete it.';

/** Shortcode prefixes that page builders and heavy themes use for layout and design. */
function ggds_switch_builder_prefixes(): array {
	return apply_filters(
		'ggds_switch_builder_prefixes',
		array( 'vc_', 'et_pb_', 'fusion_', 'av_', 'cs_', 'tatsu_', 'mk_', 'ux_', 'themify_', 'su_', 'tm_', 'cmsmasters_', 'kc_', 'rev_slider', 'layerslider', 'smartslider3' )
	);
}

/** Whether a shortcode tag belongs to a page builder or a heavy theme. */
function ggds_switch_is_builder_tag( string $tag ): bool {
	foreach ( ggds_switch_builder_prefixes() as $prefix ) {
		if ( str_starts_with( $tag, $prefix ) ) {
			return true;
		}
	}
	return false;
}

/**
 * Clean a post's content. Returns the cleaned content; $notes collects what a person should look at.
 *
 * @param string $content The post content as stored, or as the page builder renders it.
 * @param array  $notes   Filled with short, plain notes, such as "A slider was removed".
 */
function ggds_switch_clean( string $content, array &$notes = array() ): string {
	// Parts from the GGDS Parts plugin: the GGDS theme shows each of them itself, on every page.
	$content = (string) preg_replace( array( '/\[ggds_(?:banner|header|footer|tab_bar|breadcrumbs|reviewed)\s*\/?\]/', '#<!-- wp:ggds/[a-z-]+ (?:(?!-->).)*-->\n*#s' ), '', $content );
	if ( function_exists( 'has_blocks' ) && has_blocks( $content ) ) {
		return ggds_switch_clean_blocks( $content, $notes );
	}
	$html = ggds_switch_expand_builder_shortcodes( $content, $notes );
	return ggds_switch_clean_html( wpautop( $html ), $notes );
}

/**
 * Render only the page builder's shortcodes, leaving every other shortcode (a contact form, a gallery) in place so
 * it keeps working. A builder that is no longer installed has its shortcodes unwrapped, keeping the text, images
 * and buttons inside them.
 */
function ggds_switch_expand_builder_shortcodes( string $content, array &$notes ): string {
	global $shortcode_tags;
	if ( ! str_contains( $content, '[' ) ) {
		return $content;
	}
	// Render the registered builder shortcodes, and only those.
	$all     = $shortcode_tags;
	$builder = array_filter( $all, 'ggds_switch_is_builder_tag', ARRAY_FILTER_USE_KEY );
	if ( $builder ) {
		$shortcode_tags = $builder; // phpcs:ignore WordPress.WP.GlobalVariablesOverride
		for ( $i = 0; $i < 4 && preg_match( '/\[(' . implode( '|', array_map( 'preg_quote', array_keys( $builder ) ) ) . ')[\s\]\/]/', $content ); $i++ ) {
			$content = do_shortcode( $content );
		}
		$shortcode_tags = $all; // phpcs:ignore WordPress.WP.GlobalVariablesOverride
	}
	// Unwrap the rest of the builder's shortcodes: their content stays, and images, buttons and headings kept in
	// their attributes become ordinary HTML.
	$prefixes = implode( '|', array_map( static fn( $p ) => preg_quote( $p, '/' ), ggds_switch_builder_prefixes() ) );
	return (string) preg_replace_callback(
		'/\[(\/?)((?:' . $prefixes . ')[\w-]*)([^\]]*)\]/',
		static function ( array $m ) use ( &$notes ): string {
			if ( '/' === $m[1] ) {
				return "\n";
			}
			$tag  = $m[2];
			$atts = shortcode_parse_atts( trim( $m[3], ' /' ) );
			$atts = is_array( $atts ) ? $atts : array();
			if ( preg_match( '/slider|carousel|revolution|layerslider/', $tag ) ) {
				$notes['slider'] = 'A slider or carousel was taken apart: its slides are now ordinary text. Keep the most important message, and delete the rest.';
				return '';
			}
			$out = '';
			foreach ( array( 'image', 'src', 'image_url', 'img', 'image_id' ) as $key ) {
				if ( ! empty( $atts[ $key ] ) ) {
					$src = is_numeric( $atts[ $key ] ) ? (string) wp_get_attachment_image_url( (int) $atts[ $key ], 'large' ) : (string) $atts[ $key ];
					$alt = is_numeric( $atts[ $key ] ) ? (string) get_post_meta( (int) $atts[ $key ], '_wp_attachment_image_alt', true ) : (string) ( $atts['alt'] ?? '' );
					if ( '' !== $src ) {
						$out .= "\n<p><img src=\"" . esc_url( $src ) . '" alt="' . esc_attr( $alt ) . "\"></p>\n";
					}
					break;
				}
			}
			$text = '';
			foreach ( array( 'title', 'text', 'heading', 'button_text', 'label' ) as $key ) {
				if ( ! empty( $atts[ $key ] ) ) {
					// WPBakery writes square brackets in a title as `{` and `}`.
					$text = trim( wp_strip_all_tags( str_replace( array( '`{`', '`}`' ), array( '[', ']' ), rawurldecode( (string) $atts[ $key ] ) ) ) );
					break;
				}
			}
			$link = '';
			foreach ( array( 'link', 'url', 'button_url', 'href' ) as $key ) {
				if ( ! empty( $atts[ $key ] ) ) {
					// WPBakery writes links as "url:https%3A%2F%2F...|title:...".
					$link = preg_match( '/(?:^|\|)url:([^|]+)/', (string) $atts[ $key ], $u ) ? rawurldecode( $u[1] ) : (string) $atts[ $key ];
					break;
				}
			}
			if ( '' !== $text && '' !== $link ) {
				$out .= "\n<p><a href=\"" . esc_url( $link ) . '">' . esc_html( $text ) . "</a></p>\n";
			} elseif ( '' !== $text && preg_match( '/heading|title/', $tag ) ) {
				$out .= "\n<h2>" . esc_html( $text ) . "</h2>\n";
			} elseif ( '' !== $text && str_contains( $tag, 'button' ) ) {
				$out            .= "\n<p>" . esc_html( $text ) . "</p>\n";
				$notes['button'] = GGDS_SWITCH_BUTTON_NOTE;
			} elseif ( '' !== $text ) {
				// The title of an accordion section, a tab, a toggle or a box: often the question its content answers.
				// Under the title of the accordion or the tabs as a whole, when that has one.
				$level           = preg_match( '/(accordion|tabs|tour|toggles)$/', $tag ) ? 'h2' : 'h3';
				$out            .= "\n<{$level}>" . esc_html( $text ) . "</{$level}>\n";
				$notes['titles'] = 'The titles of accordions, tabs, toggles or boxes are now headings, with their content under them. Check that they read well in that order.';
			}
			return $out . "\n";
		},
		$content
	);
}

/** Block content: core blocks keep their structure without colours and inline styles; other blocks become HTML. */
function ggds_switch_clean_blocks( string $content, array &$notes ): string {
	$walk = static function ( array $blocks ) use ( &$walk, &$notes ): array {
		$out = array();
		foreach ( $blocks as $block ) {
			$name = (string) ( $block['blockName'] ?? '' );
			if ( '' === $name ) {
				if ( '' === trim( (string) $block['innerHTML'] ) ) {
					$out[] = $block; // the blank lines between blocks: a page with nothing to clean does not change at all
					continue;
				}
				$html = ggds_switch_clean_html( (string) $block['innerHTML'], $notes, false );
				if ( '' !== trim( $html ) ) {
					$out[] = array( 'blockName' => null, 'attrs' => array(), 'innerBlocks' => array(), 'innerHTML' => "\n" . $html . "\n", 'innerContent' => array( "\n" . $html . "\n" ) );
				}
				continue;
			}
			$core_static = str_starts_with( $name, 'core/' ) && ! in_array( $name, array( 'core/html', 'core/shortcode', 'core/freeform', 'core/cover', 'core/media-text' ), true );
			if ( $core_static ) {
				foreach ( array( 'style', 'textColor', 'backgroundColor', 'gradient', 'fontSize', 'fontFamily', 'borderColor', 'className' ) as $key ) {
					unset( $block['attrs'][ $key ] );
				}
				$block['innerContent'] = array_map( static fn( $c ) => is_string( $c ) ? ggds_switch_strip_presentation( $c ) : $c, $block['innerContent'] );
				$block['innerHTML']    = ggds_switch_strip_presentation( (string) $block['innerHTML'] );
				if ( 'core/paragraph' === $name && 1 === count( $block['innerContent'] ) && '' !== trim( $block['innerHTML'] ) && ! preg_match( '/<p\b/i', $block['innerHTML'] ) ) {
					// Its <center> was its only element: a paragraph block needs its paragraph.
					$block['innerHTML']    = "\n<p>" . trim( $block['innerHTML'] ) . "</p>\n";
					$block['innerContent'] = array( $block['innerHTML'] );
				}
				$block['innerBlocks']  = $walk( $block['innerBlocks'] );
				$out[]                 = $block;
				continue;
			}
			// Other blocks (a page builder's, a theme's, or a raw HTML or shortcode block): what visitors see, cleaned.
			if ( 'core/shortcode' === $name ) {
				$rendered = ggds_switch_expand_builder_shortcodes( (string) $block['innerHTML'], $notes );
				$html     = ggds_switch_clean_html( wpautop( $rendered ), $notes, false );
			} else {
				$rendered = render_block( $block );
				$html     = ggds_switch_clean_html( '' !== trim( $rendered ) ? $rendered : (string) $block['innerHTML'], $notes, false );
			}
			if ( '' !== trim( $html ) ) {
				$out[] = array( 'blockName' => null, 'attrs' => array(), 'innerBlocks' => array(), 'innerHTML' => "\n" . $html . "\n", 'innerContent' => array( "\n" . $html . "\n" ) );
			}
		}
		return $out;
	};
	return serialize_blocks( ggds_switch_order_block_headings( $walk( parse_blocks( $content ) ) ) );
}

/** ggds_switch_order_headings(), across all of a post's blocks: in their HTML and in the blocks' own settings. */
function ggds_switch_order_block_headings( array $blocks ): array {
	preg_match_all( '/<h([1-6])\b/i', serialize_blocks( $blocks ), $found );
	$map  = ggds_switch_heading_map( array_map( 'intval', $found[1] ) );
	$html = static fn( $c ) => is_string( $c ) ? (string) preg_replace_callback( '/<(\/?)h([1-6])\b/i', static fn( $m ) => '<' . $m[1] . 'h' . ( $map[ (int) $m[2] ] ?? $m[2] ), $c ) : $c;
	$walk = static function ( array $blocks ) use ( &$walk, $map, $html ): array {
		foreach ( $blocks as &$block ) {
			$default = array( 'core/heading' => 2, 'core/accordion-heading' => 3 )[ (string) $block['blockName'] ] ?? 0;
			if ( $default ) {
				$to = $map[ (int) ( $block['attrs']['level'] ?? $default ) ] ?? $default;
				if ( $to === $default ) {
					unset( $block['attrs']['level'] );
				} else {
					$block['attrs']['level'] = $to;
				}
			}
			$block['innerContent'] = array_map( $html, $block['innerContent'] );
			$block['innerHTML']    = $html( $block['innerHTML'] );
			$block['innerBlocks']  = $walk( $block['innerBlocks'] );
		}
		return $blocks;
	};
	return $walk( $blocks );
}

/**
 * Take inline styles, event handlers, old colour and alignment attributes, and colour, size and font classes out of a
 * piece of block markup, and unwrap <font>, <center> and the spans that only carried a style. A piece can be half an
 * element (a group's opening tag, without its end), so this reads tags, not a document; the rest stays byte for byte,
 * or the editor would call the block broken.
 */
function ggds_switch_strip_presentation( string $html ): string {
	$tags = new WP_HTML_Tag_Processor( $html );
	while ( $tags->next_tag() ) {
		$gone = array_merge( array( 'style', 'align', 'valign', 'bgcolor', 'color', 'face', 'background', 'border', 'cellpadding', 'cellspacing' ), (array) $tags->get_attribute_names_with_prefix( 'on' ) );
		foreach ( $gone as $name ) {
			if ( null !== $tags->get_attribute( $name ) ) {
				$tags->remove_attribute( $name );
			}
		}
		$class = $tags->get_attribute( 'class' );
		if ( is_string( $class ) ) {
			$all  = preg_split( '/\s+/', $class, -1, PREG_SPLIT_NO_EMPTY );
			$keep = array_filter( $all, static fn( $c ) => ! preg_match( '/^(has-|is-style-|is-layout-|wp-container-|wp-elements-)/', $c ) );
			if ( ! $keep ) {
				$tags->remove_attribute( 'class' );
			} elseif ( count( $keep ) !== count( $all ) ) {
				$tags->set_attribute( 'class', implode( ' ', $keep ) );
			}
		}
	}
	// "<p >", where the only attribute was: "<p>".
	$html = (string) preg_replace( '/(<[a-z][a-z0-9-]*)\s+>/i', '$1>', $tags->get_updated_html() );
	$rest = '(?:"[^"]*"|\'[^\']*\'|[^\'">])*';
	$html = (string) preg_replace( '#</?(?:font|center|big|tt|blink|marquee)(?=[\s/>])' . $rest . '>#i', '', $html );
	$open = array(); // for each open span, whether it stays
	return (string) preg_replace_callback(
		'#<(/?)span(?=[\s/>])(' . $rest . ')>#i',
		static function ( array $m ) use ( &$open ): string {
			if ( '/' === $m[1] ) {
				return ( array_pop( $open ) ?? true ) ? $m[0] : '';
			}
			$open[] = '' !== trim( $m[2], " \t\n\r/" );
			return end( $open ) ? $m[0] : '';
		},
		$html
	);
}

/** Elements kept, each with the attributes it may keep. Everything else is unwrapped (its content stays). */
function ggds_switch_allowed(): array {
	$cell = array( 'colspan', 'rowspan', 'scope', 'headers' );
	return array(
		'p' => array(), 'br' => array(), 'hr' => array(), 'strong' => array(), 'em' => array(), 'u' => array(), 'small' => array(),
		'sub' => array(), 'sup' => array(), 'mark' => array(), 'code' => array(), 'pre' => array(), 'kbd' => array(), 'cite' => array(),
		'q' => array( 'cite' ), 'abbr' => array( 'title' ), 'time' => array( 'datetime' ), 'blockquote' => array( 'cite' ),
		'h2' => array( 'id' ), 'h3' => array( 'id' ), 'h4' => array( 'id' ), 'h5' => array( 'id' ), 'h6' => array( 'id' ),
		'ul' => array(), 'ol' => array( 'start', 'reversed', 'type' ), 'li' => array(), 'dl' => array(), 'dt' => array(), 'dd' => array(),
		'a' => array( 'href', 'id', 'hreflang', 'download' ), 'img' => array( 'src', 'alt', 'width', 'height', 'srcset', 'sizes', 'class' ),
		'figure' => array(), 'figcaption' => array(), 'table' => array(), 'caption' => array(), 'thead' => array(), 'tbody' => array(),
		'tfoot' => array(), 'tr' => array(), 'th' => $cell, 'td' => $cell, 'colgroup' => array(), 'col' => array( 'span' ),
		'details' => array(), 'summary' => array(),
		'iframe' => array( 'src', 'title', 'width', 'height', 'allow', 'allowfullscreen', 'loading' ),
		'video' => array( 'src', 'controls', 'poster', 'width', 'height', 'preload' ), 'audio' => array( 'src', 'controls', 'preload' ),
		'source' => array( 'src', 'type' ), 'track' => array( 'src', 'kind', 'srclang', 'label', 'default' ),
	);
}

/** Elements removed with everything in them, once ggds_switch_rescue() has taken out or noted what they meant. */
function ggds_switch_removed(): array {
	return array( 'script', 'style', 'noscript', 'link', 'meta', 'template', 'object', 'embed', 'canvas', 'form', 'input', 'select', 'textarea', 'svg', 'map' );
}

/** A link's or an embedded file's address, when it is one of these kinds or on this website; otherwise ''. */
function ggds_switch_address( string $url, array $kinds = array( 'http', 'https' ) ): string {
	$url = trim( $url );
	if ( '' === $url || str_starts_with( $url, '#' ) ) {
		return '';
	}
	// "files/report.pdf": WordPress would read "files" as a website's name.
	if ( ! preg_match( '#^([a-z][a-z0-9+.-]*:|/|\?|www\.)#i', $url ) ) {
		return ltrim( esc_url_raw( '/' . $url, $kinds ), '/' );
	}
	return esc_url_raw( $url, $kinds );
}

/** What an element says it is: its aria-label, title, or (for a drawing) its <title>. */
function ggds_switch_label_of( DOMElement $el ): string {
	foreach ( array( 'aria-label', 'title', 'alt' ) as $attr ) {
		if ( '' !== trim( $el->getAttribute( $attr ) ) ) {
			return trim( $el->getAttribute( $attr ) );
		}
	}
	$title = $el->getElementsByTagName( 'title' )->item( 0 );
	return $title ? trim( $title->textContent ) : '';
}

/** An element's text on one line. */
function ggds_switch_text_of( DOMElement $el ): string {
	return trim( (string) preg_replace( '/\s+/u', ' ', str_replace( "\xc2\xa0", ' ', $el->textContent ) ) );
}

/** Whether an element is inside one of these. */
function ggds_switch_inside( DOMElement $el, array $tags ): bool {
	for ( $up = $el->parentNode; $up instanceof DOMElement; $up = $up->parentNode ) {
		if ( in_array( strtolower( $up->nodeName ), $tags, true ) ) {
			return true;
		}
	}
	return false;
}

/**
 * Before elements are removed with their content: keep what they meant, or note it. An embedded file becomes a link to
 * it; a button's or a label's words stay, as a heading when they open something; an in-page menu keeps its links; a
 * chart, a drawing with words and a form field are noted.
 */
function ggds_switch_rescue( DOMElement $root, DOMDocument $doc, array &$notes ): void {
	$all = static fn( string $tag ): array => array_filter( iterator_to_array( $root->getElementsByTagName( $tag ) ), static fn( $el ) => ! ggds_switch_inside( $el, array( 'form' ) ) );

	// Inner ones first: an <object> often holds an <embed> of the same file, for old browsers.
	foreach ( array( 'embed', 'object' ) as $tag ) {
		foreach ( array_reverse( $all( $tag ) ) as $el ) {
			$url = ggds_switch_address( $el->getAttribute( 'object' === $tag ? 'data' : 'src' ) );
			foreach ( '' === $url ? $el->getElementsByTagName( 'param' ) : array() as $param ) {
				if ( in_array( strtolower( $param->getAttribute( 'name' ) ), array( 'movie', 'src', 'filename', 'url' ), true ) ) {
					$url = ggds_switch_address( $param->getAttribute( 'value' ) );
				}
			}
			$linked = false;
			foreach ( $el->getElementsByTagName( 'a' ) as $a ) {
				$linked = $linked || '' === $url || ggds_switch_address( $a->getAttribute( 'href' ) ) === $url;
			}
			if ( $linked ) {
				$notes['file'] = 'An embedded file is now a link to it. Check the link, and say what the file is and how big it is.';
				ggds_switch_unwrap( $el ); // what it shows when it cannot open the file: the link is in there
				continue;
			}
			if ( '' === $url ) {
				if ( '' !== ggds_switch_text_of( $el ) || $el->getElementsByTagName( 'img' )->length ) {
					ggds_switch_unwrap( $el );
				}
				$notes['file-lost'] = 'An embedded file was removed, because its address could not be read. Link to the file if people need it.';
				continue;
			}
			$name = ggds_switch_label_of( $el );
			$name = '' !== $name ? $name : rawurldecode( basename( (string) wp_parse_url( $url, PHP_URL_PATH ) ) );
			$a    = $doc->createElement( 'a' );
			$a->setAttribute( 'href', $url );
			$a->appendChild( $doc->createTextNode( '' !== $name ? $name : $url ) );
			$link = $a;
			if ( ! ggds_switch_inside( $el, array( 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'strong', 'em', 'a', 'object' ) ) ) {
				$link = $doc->createElement( 'p' );
				$link->appendChild( $a );
			}
			$el->parentNode->replaceChild( $link, $el );
			$notes['file'] = 'An embedded file is now a link to it. Check the link, and say what the file is and how big it is.';
		}
	}

	$headings = array( 'h1', 'h2', 'h3', 'h4', 'h5', 'h6' );
	foreach ( array_reverse( $all( 'button' ) ) as $el ) {
		$text = ggds_switch_text_of( $el );
		$look = $el->getAttribute( 'class' ) . ' ' . $el->getAttribute( 'id' );
		if ( '' === $text || preg_match( '/^(next|prev|previous|close|menu|play|pause|[\W\d_]+)$/iu', $text ) ) {
			$el->parentNode->removeChild( $el ); // a slider's arrow, a dot, a cross: it worked the page, and said nothing
		} elseif ( ggds_switch_inside( $el, array_merge( $headings, array( 'summary' ) ) ) ) {
			ggds_switch_unwrap( $el );
		} elseif ( $el->hasAttribute( 'aria-expanded' ) || $el->hasAttribute( 'aria-controls' ) || 'tab' === $el->getAttribute( 'role' ) || preg_match( '/accordion|toggle|collaps|faq|\btab/i', $look ) ) {
			ggds_switch_rename( $el, 'h3' );
			$notes['opener'] = 'Buttons that opened a section or a tab are now headings. Check that each one has its own content under it.';
		} else {
			ggds_switch_rename( $el, ggds_switch_inside( $el, array( 'p', 'a', 'li' ) ) ? 'span' : 'div' );
			$notes['button'] = GGDS_SWITCH_BUTTON_NOTE;
		}
	}

	// Labels: the question of an accordion made with a hidden checkbox, or a field's name.
	$boxes = array();
	foreach ( $all( 'input' ) as $el ) {
		if ( in_array( strtolower( $el->getAttribute( 'type' ) ), array( 'checkbox', 'radio' ), true ) && '' !== $el->getAttribute( 'id' ) ) {
			$boxes[ $el->getAttribute( 'id' ) ] = true;
		} elseif ( 'hidden' !== strtolower( $el->getAttribute( 'type' ) ) ) {
			$notes['field'] = 'A form field outside a form was removed. Its label is kept as text: delete it, or link to the form.';
		}
	}
	foreach ( array( 'select', 'textarea' ) as $tag ) {
		foreach ( $all( $tag ) as $el ) {
			$notes['field'] = 'A form field outside a form was removed. Its label is kept as text: delete it, or link to the form.';
			$links          = $doc->createElement( 'ul' );
			foreach ( $el->getElementsByTagName( 'option' ) as $option ) {
				// A "go to" list: its choices are addresses.
				$to = trim( $option->getAttribute( 'value' ) );
				if ( preg_match( '#^(https?://|/[^/])#i', $to ) && '' !== ggds_switch_text_of( $option ) ) {
					$a = $doc->createElement( 'a' );
					$a->setAttribute( 'href', $to );
					$a->appendChild( $doc->createTextNode( ggds_switch_text_of( $option ) ) );
					$links->appendChild( $doc->createElement( 'li' ) )->appendChild( $a );
				}
			}
			if ( $links->firstChild ) {
				$el->parentNode->insertBefore( $links, $el );
			}
		}
	}
	foreach ( array_reverse( $all( 'label' ) ) as $el ) {
		if ( isset( $boxes[ $el->getAttribute( 'for' ) ] ) && '' !== ggds_switch_text_of( $el ) && ! ggds_switch_inside( $el, $headings ) ) {
			ggds_switch_rename( $el, 'h3' );
			$notes['opener'] = 'Buttons that opened a section or a tab are now headings. Check that each one has its own content under it.';
		} else {
			ggds_switch_rename( $el, ggds_switch_inside( $el, array_merge( $headings, array( 'p', 'a', 'li' ) ) ) ? 'span' : 'div' );
		}
	}

	foreach ( array_reverse( $all( 'nav' ) ) as $el ) {
		if ( '' !== ggds_switch_text_of( $el ) ) {
			$notes['nav'] = 'A menu inside the page is now a list of links. Check each one still goes somewhere, or delete the list.';
		}
		ggds_switch_rename( $el, 'div' );
	}

	foreach ( $all( 'map' ) as $el ) {
		$links = $doc->createElement( 'ul' );
		foreach ( $el->getElementsByTagName( 'area' ) as $area ) {
			if ( '' !== trim( $area->getAttribute( 'href' ) ) ) {
				$a = $doc->createElement( 'a' );
				$a->setAttribute( 'href', $area->getAttribute( 'href' ) );
				$a->appendChild( $doc->createTextNode( ggds_switch_label_of( $area ) ?: $area->getAttribute( 'href' ) ) );
				$links->appendChild( $doc->createElement( 'li' ) )->appendChild( $a );
			}
		}
		if ( $links->firstChild ) {
			$el->parentNode->insertBefore( $links, $el );
			$notes['map'] = 'The links on a picture are now a list of links. Check that each one says where it goes.';
		}
	}

	$lost = static function ( string $what, string $words ) use ( &$notes ): void {
		$words = mb_strlen( $words ) > 120 ? mb_substr( $words, 0, 119 ) . '…' : $words;
		$notes[ 'chart-' . md5( $what . $words ) ] = sprintf( '%s was removed%s. Add it back as a picture with a description (alt text), or as a table of its figures.', $what, '' !== $words ? ': “' . $words . '”' : '' );
	};
	foreach ( $all( 'canvas' ) as $el ) {
		$label = ggds_switch_label_of( $el );
		$lost( 'A chart or drawing made by a script', '' !== $label ? $label : ggds_switch_text_of( $el ) );
	}
	foreach ( array_reverse( $all( 'svg' ) ) as $el ) {
		$label = ggds_switch_label_of( $el );
		$text  = ggds_switch_text_of( $el );
		$words = '' !== $label ? $label : $text;
		if ( '' === $words || 'true' === $el->getAttribute( 'aria-hidden' ) || ggds_switch_inside( $el, array( 'svg' ) ) ) {
			continue; // decoration, or part of a drawing already looked at
		}
		for ( $a = $el->parentNode; $a instanceof DOMElement && 'a' !== strtolower( $a->nodeName ); ) {
			$a = $a->parentNode;
		}
		if ( $a instanceof DOMElement && ggds_switch_text_of( $a ) === $text ) {
			$el->parentNode->replaceChild( $doc->createTextNode( $words ), $el ); // an icon that is a link's only name
		} else {
			$lost( 'A drawing', $words );
		}
	}
}

/** Block-level elements: a wrapper holding none of them becomes a paragraph. */
function ggds_switch_blocks(): array {
	return array( 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'dl', 'table', 'figure', 'blockquote', 'pre', 'hr', 'details', 'iframe', 'video', 'audio',
		'div', 'section', 'article', 'aside', 'header', 'footer', 'main', 'center', 'address', 'li', 'tr', 'td', 'th', 'form', 'nav' );
}

/** Clean a piece of HTML (see the top of this file). $order: put its headings in order (not for one part of a post). */
function ggds_switch_clean_html( string $html, array &$notes = array(), bool $order = true ): string {
	if ( '' === trim( $html ) ) {
		return '';
	}
	$doc      = new DOMDocument();
	$previous = libxml_use_internal_errors( true );
	$doc->loadHTML( '<?xml encoding="utf-8"?><div id="ggds-switch-root">' . $html . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NOERROR | LIBXML_NOWARNING );
	libxml_clear_errors();
	libxml_use_internal_errors( $previous );
	$root = $doc->getElementById( 'ggds-switch-root' );
	if ( ! $root ) {
		return wp_kses_post( $html );
	}
	$allowed = ggds_switch_allowed();
	$blocks  = ggds_switch_blocks();

	// Removed with their content, after what they meant is kept or noted. Forms are noted, because people rely on them.
	ggds_switch_rescue( $root, $doc, $notes );
	foreach ( ggds_switch_removed() as $tag ) {
		foreach ( iterator_to_array( $root->getElementsByTagName( $tag ) ) as $el ) {
			if ( 'form' === $tag ) {
				$notes['form'] = 'A form made by the page builder was removed. Add it back with a form plugin that works under GGDS\'s security policy, or link to the form.';
			}
			if ( $el->parentNode ) {
				$el->parentNode->removeChild( $el );
			}
		}
	}

	// Children before their parents, so a wrapper is judged by what is left inside it.
	$elements = array_reverse( iterator_to_array( $root->getElementsByTagName( '*' ) ) );
	foreach ( $elements as $el ) {
		if ( ! $el->parentNode ) {
			continue;
		}
		$tag   = strtolower( $el->nodeName );
		$class = strtolower( (string) $el->getAttribute( 'class' ) );
		if ( preg_match( '/\b(slider|carousel|swiper|slick|owl-|rev_slider|flexslider)/', $class ) ) {
			$notes['slider'] = 'A slider or carousel was taken apart: its slides are now ordinary text. Keep the most important message, and delete the rest.';
		}
		// Lazy-loaded images: the real address is in a data attribute.
		if ( 'img' === $tag ) {
			foreach ( array( 'data-src', 'data-lazy-src', 'data-original', 'data-lazy' ) as $attr ) {
				if ( $el->getAttribute( $attr ) ) {
					$el->setAttribute( 'src', $el->getAttribute( $attr ) );
					break;
				}
			}
			foreach ( array( 'data-srcset', 'data-lazy-srcset' ) as $attr ) {
				if ( $el->getAttribute( $attr ) ) {
					$el->setAttribute( 'srcset', $el->getAttribute( $attr ) );
				}
			}
			$src = esc_url_raw( (string) $el->getAttribute( 'src' ), array( 'http', 'https' ) );
			if ( '' === $src ) {
				$el->parentNode->removeChild( $el );
				continue;
			}
			$el->setAttribute( 'src', $src );
			if ( ! $el->hasAttribute( 'alt' ) ) {
				$el->setAttribute( 'alt', '' );
				$notes['alt'] = 'Some images have no description (alt text). Add one to each image that carries information.';
			}
			// Keep only WordPress's own image class, which lets it pick the right size.
			preg_match( '/\bwp-image-\d+\b/', (string) $el->getAttribute( 'class' ), $wp_image );
			$el->removeAttribute( 'class' );
			if ( $wp_image ) {
				$el->setAttribute( 'class', $wp_image[0] );
			}
		}
		// Media addresses are web addresses only (never javascript: or data:), because the switch saves content
		// without WordPress's HTML filter.
		if ( in_array( $tag, array( 'iframe', 'video', 'audio', 'source', 'track' ), true ) ) {
			foreach ( array( 'src', 'poster' ) as $attr ) {
				if ( $el->hasAttribute( $attr ) ) {
					$safe = esc_url_raw( (string) $el->getAttribute( $attr ), array( 'http', 'https' ) );
					if ( '' === $safe ) {
						$el->removeAttribute( $attr );
					} else {
						$el->setAttribute( $attr, $safe );
					}
				}
			}
			if ( in_array( $tag, array( 'iframe', 'source', 'track' ), true ) && ! $el->hasAttribute( 'src' ) ) {
				$el->parentNode->removeChild( $el );
				continue;
			}
		}
		if ( 'iframe' === $tag ) {
			$host = (string) wp_parse_url( (string) $el->getAttribute( 'src' ), PHP_URL_HOST );
			$notes[ 'embed-' . $host ] = sprintf( 'An embedded %s frame is kept. Under GGDS\'s strict security policy it shows only if your policy allows that address (frame-src), so check it, or link to it instead.', '' !== $host ? $host : 'page' );
			if ( ! $el->getAttribute( 'title' ) ) {
				$el->setAttribute( 'title', 'Embedded content' );
			}
		}
		if ( 'b' === $tag ) {
			$el = ggds_switch_rename( $el, 'strong' );
			$tag = 'strong';
		} elseif ( 'i' === $tag && '' !== trim( $el->textContent ) ) {
			$el = ggds_switch_rename( $el, 'em' );
			$tag = 'em';
		} elseif ( 'h1' === $tag ) {
			// The page's title is its only top heading.
			$el = ggds_switch_rename( $el, 'h2' );
			$tag = 'h2';
		}
		if ( 'a' === $tag ) {
			$href = trim( (string) $el->getAttribute( 'href' ) );
			$safe = '' === $href || '#' === $href ? '' : ggds_switch_address( $href, array( 'http', 'https', 'mailto', 'tel' ) );
			if ( '' === $safe && ! str_starts_with( $href, '#' ) && ! str_starts_with( $href, '/' ) ) {
				ggds_switch_unwrap( $el );
				continue;
			}
			$el->setAttribute( 'href', '' !== $safe ? $safe : $href );
		}
		if ( ! isset( $allowed[ $tag ] ) ) {
			// A wrapper: a paragraph if it holds only text and inline parts, otherwise its content takes its place.
			$has_block = false;
			foreach ( $el->childNodes as $child ) {
				if ( XML_ELEMENT_NODE === $child->nodeType && in_array( strtolower( $child->nodeName ), $blocks, true ) ) {
					$has_block = true;
					break;
				}
			}
			$text = trim( str_replace( "\xc2\xa0", ' ', $el->textContent ) );
			if ( in_array( $tag, $blocks, true ) && ! $has_block && ( '' !== $text || $el->getElementsByTagName( 'img' )->length ) ) {
				ggds_switch_strip_attributes( ggds_switch_rename( $el, 'p' ), array() );
			} elseif ( '' === $text && ! $el->getElementsByTagName( 'img' )->length && ! $el->getElementsByTagName( 'iframe' )->length ) {
				$el->parentNode->removeChild( $el );
			} else {
				ggds_switch_unwrap( $el );
			}
			continue;
		}
		ggds_switch_strip_attributes( $el, $allowed[ $tag ] );
	}

	ggds_switch_tidy( $root, $doc );
	if ( $order ) {
		ggds_switch_order_headings( $root, $doc );
	}

	$out = '';
	foreach ( $root->childNodes as $child ) {
		$out .= $doc->saveHTML( $child );
	}
	$out = (string) preg_replace( '/(<\/(p|h[2-6]|ul|ol|dl|table|figure|blockquote|pre|details)>|<hr>)\s*/', "$1\n\n", $out );
	return trim( (string) preg_replace( "/\n{3,}/", "\n\n", $out ) );
}

/** Keep only the listed attributes. */
function ggds_switch_strip_attributes( DOMElement $el, array $keep ): void {
	foreach ( iterator_to_array( $el->attributes ) as $attr ) {
		if ( ! in_array( $attr->nodeName, $keep, true ) ) {
			$el->removeAttribute( $attr->nodeName );
		}
	}
}

/** Replace an element with one of another name, keeping its attributes and content. */
function ggds_switch_rename( DOMElement $el, string $name ): DOMElement {
	$new = $el->ownerDocument->createElement( $name );
	foreach ( iterator_to_array( $el->attributes ) as $attr ) {
		$new->setAttribute( $attr->nodeName, $attr->nodeValue );
	}
	while ( $el->firstChild ) {
		$new->appendChild( $el->firstChild );
	}
	$el->parentNode->replaceChild( $new, $el );
	return $new;
}

/** Put an element's content in its place. */
function ggds_switch_unwrap( DOMElement $el ): void {
	$parent = $el->parentNode;
	while ( $el->firstChild ) {
		$parent->insertBefore( $el->firstChild, $el );
	}
	$parent->removeChild( $el );
}

/** Empty paragraphs go; loose text and inline parts at the top become paragraphs; paragraphs never nest. */
function ggds_switch_tidy( DOMElement $root, DOMDocument $doc ): void {
	// A paragraph inside a paragraph (from a wrapper inside a wrapper) is unwrapped.
	foreach ( array_reverse( iterator_to_array( $root->getElementsByTagName( 'p' ) ) ) as $p ) {
		if ( $p->parentNode && 'p' === strtolower( $p->parentNode->nodeName ) ) {
			ggds_switch_unwrap( $p->parentNode );
		}
	}
	$blocks = array( 'p', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'dl', 'table', 'figure', 'blockquote', 'pre', 'hr', 'details', 'iframe', 'video', 'audio' );
	// So is a paragraph around a heading or a list (WordPress puts one around a button that is now a heading): the
	// text beside it gets a paragraph of its own, below.
	foreach ( array_reverse( iterator_to_array( $root->getElementsByTagName( 'p' ) ) ) as $p ) {
		foreach ( $p->childNodes as $child ) {
			if ( XML_ELEMENT_NODE === $child->nodeType && in_array( strtolower( $child->nodeName ), array_diff( $blocks, array( 'iframe', 'video', 'audio' ) ), true ) ) {
				ggds_switch_unwrap( $p );
				break;
			}
		}
	}
	$run = null;
	foreach ( iterator_to_array( $root->childNodes ) as $node ) {
		$is_block = XML_ELEMENT_NODE === $node->nodeType && in_array( strtolower( $node->nodeName ), $blocks, true );
		if ( $is_block ) {
			$run = null;
			continue;
		}
		if ( XML_TEXT_NODE === $node->nodeType && '' === trim( str_replace( "\xc2\xa0", ' ', $node->nodeValue ) ) ) {
			if ( $run ) {
				$run->appendChild( $node );
			}
			continue;
		}
		if ( ! $run ) {
			$run = $doc->createElement( 'p' );
			$root->insertBefore( $run, $node );
		}
		$run->appendChild( $node );
	}
	foreach ( array_reverse( iterator_to_array( $root->getElementsByTagName( '*' ) ) ) as $el ) {
		if ( ! in_array( strtolower( $el->nodeName ), array( 'p', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'strong', 'em', 'span', 'a', 'figcaption', 'blockquote' ), true ) ) {
			continue;
		}
		// Line breaks at the start or end of a paragraph do nothing.
		while ( $el->firstChild && ( ( XML_ELEMENT_NODE === $el->firstChild->nodeType && 'br' === $el->firstChild->nodeName ) || ( XML_TEXT_NODE === $el->firstChild->nodeType && '' === trim( str_replace( "\xc2\xa0", ' ', $el->firstChild->nodeValue ) ) ) ) ) {
			$el->removeChild( $el->firstChild );
		}
		while ( $el->lastChild && ( ( XML_ELEMENT_NODE === $el->lastChild->nodeType && 'br' === $el->lastChild->nodeName ) || ( XML_TEXT_NODE === $el->lastChild->nodeType && '' === trim( str_replace( "\xc2\xa0", ' ', $el->lastChild->nodeValue ) ) ) ) ) {
			$el->removeChild( $el->lastChild );
		}
		$empty = '' === trim( str_replace( "\xc2\xa0", ' ', $el->textContent ) ) && ! $el->getElementsByTagName( 'img' )->length && ! $el->getElementsByTagName( 'iframe' )->length;
		if ( $empty && $el->parentNode ) {
			$el->parentNode->removeChild( $el );
		}
	}
}

/** Which level each heading level used becomes: in order from level 2, under the page title, with none left out. */
function ggds_switch_heading_map( array $levels ): array {
	$used = array_unique( array_map( static fn( $l ) => max( 2, $l ), $levels ) ); // the page's title is its only h1
	sort( $used );
	$map = array();
	foreach ( array_values( $used ) as $i => $level ) {
		$map[ $level ] = 2 + $i;
	}
	return $map ? $map + array( 1 => 2 ) : array();
}

/** Headings in order, starting at level 2 under the page title: levels used are moved up, keeping their order. */
function ggds_switch_order_headings( DOMElement $root, DOMDocument $doc ): void {
	$xpath    = new DOMXPath( $doc );
	$headings = iterator_to_array( $xpath->query( './/h2|.//h3|.//h4|.//h5|.//h6', $root ) );
	$map      = ggds_switch_heading_map( array_map( static fn( $h ) => (int) substr( $h->nodeName, 1 ), $headings ) );
	foreach ( $headings as $h ) {
		$to = $map[ (int) substr( $h->nodeName, 1 ) ];
		if ( 'h' . $to !== $h->nodeName ) {
			ggds_switch_rename( $h, 'h' . $to );
		}
	}
}
