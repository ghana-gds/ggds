// Settings > GGDS: choose the logo from the Media Library. Without this script, the website's own logo is used.
( function () {
	const field = document.getElementById( 'ggds-logo' );
	const image = document.getElementById( 'ggds-logo-image' );
	const choose = document.getElementById( 'ggds-logo-choose' );
	const remove = document.getElementById( 'ggds-logo-remove' );
	// Not the hidden attribute: WordPress's own button style beats it.
	const visible = ( el, yes ) => { el.style.display = yes ? '' : 'none'; };
	const show = ( id, url ) => {
		field.value = id;
		image.src = url;
		visible( image, url );
		visible( remove, url );
	};
	let frame;
	visible( choose, true );
	visible( remove, image.getAttribute( 'src' ) );
	choose.addEventListener( 'click', () => {
		if ( ! frame ) {
			frame = window.wp.media( { title: choose.textContent, library: { type: 'image' }, multiple: false } );
			frame.on( 'select', () => {
				const chosen = frame.state().get( 'selection' ).first().toJSON();
				show( chosen.id, chosen.url );
			} );
		}
		frame.open();
	} );
	remove.addEventListener( 'click', () => {
		show( 0, '' );
		choose.focus();
	} );
} )();
