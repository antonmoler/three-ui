import { afterEach, expect, mock, test } from 'bun:test';

import './core-fixtures.js';
import { defineUI, type UIRuntime } from '../src/declarative/index.js';
import { registerMSDFText } from '../src/declarative/msdf/index.js';
import { stubVirtualFonts } from '../src/testing/index.js';

stubVirtualFonts( mock.module, [ 'stubbedHud' ] );

const mounted: UIRuntime[] = [];
afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

test( 'a stubbed virtual font imports, and lays text out', async () => {

	const { default: font } = await import( 'virtual:three-ui-font/stubbedHud' );
	registerMSDFText( { stubbedHud: font } );
	const ui = defineUI( {
		type: 'Panel', style: { width: '100%', height: '100%' },
		children: [ { type: 'Text', id: 'label', text: 'HELLO', style: { width: 300, height: 60, fontSize: 32, fontFamily: 'stubbedHud' } } ],
	} );
	mounted.push( ui );
	await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
	const block = ui.get( 'label' )!.block as unknown as { lines: { width: number }[] };
	// Five 22-wide advances, the last one's glyph 20 wide.
	expect( block.lines[ 0 ]!.width ).toBeCloseTo( 4 * 22 + 20 );

} );
