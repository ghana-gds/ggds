// The parts in WordPress's editor: each shows what visitors will see, made by the same PHP.
( function ( blocks, element, blockEditor, components, ServerSideRender ) {
	const el = element.createElement;
	for ( const [ part, { title, icon } ] of Object.entries( window.ggdsParts ) ) {
		blocks.registerBlockType( 'ggds/' + part, {
			title,
			icon,
			category: 'ggds',
			edit: () => el( 'div', blockEditor.useBlockProps(),
				// Its links and buttons do nothing here, so clicking it selects the block.
				el( components.Disabled, {}, el( ServerSideRender, {
					block: 'ggds/' + part,
					EmptyResponsePlaceholder: () => el( components.Placeholder, { icon, label: title }, 'Nothing to show here.' ),
				} ) ) ),
			save: () => null,
		} );
	}
} )( window.wp.blocks, window.wp.element, window.wp.blockEditor, window.wp.components, window.wp.serverSideRender );
