import { afterEach, describe, expect, test } from 'bun:test';
import { Vector3 } from 'three';

import { defineUI, type UIRoot } from '../src/declarative/index.js';

if ( typeof document === 'undefined' ) {

	const canvas = { width: 0, height: 0 };
	const context = { canvas, fillStyle: '', fillRect: () => undefined };
	Object.defineProperty( globalThis, 'document', {
		value: { createElement: () => ( { getContext: () => context } ) },
		configurable: true,
	} );

}

describe( 'moving an element while it is scaled', () => {

	const mounted: UIRoot[] = [];
	afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.destroy(); } );

	test( 'keeps it scaled about its transformOrigin, not its own centre', async () => {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ {
				type: 'Panel', id: 'word',
				style: { position: 'absolute', width: 100, height: 50, transformOrigin: 'bottom' },
				// No duration: applied at once.
				animation: { shrink: { to: { scale: 0.5 }, duration: 0 } },
			} ],
		} );
		mounted.push( ui.root );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		const word = ui.element( 'word' );
		const block = ui.get( 'word' )!.block;
		// Its bottom middle, where it shrinks to: unscaled, 25 below its centre.
		const pivot = () => block.localToWorld( new Vector3( 0, -25, 0 ) );

		word.setPosition( { x: 500, y: 500, space: 'viewport' } );
		const unscaled = pivot();
		word.animate( 'shrink' );
		expect( block.scale.x ).toBeCloseTo( 0.5 );
		// Shrunk about its bottom middle: that stays put.
		expect( pivot().x ).toBeCloseTo( unscaled.x );
		expect( pivot().y ).toBeCloseTo( unscaled.y );

		// Placed 200 left and 300 up on screen, shrunk still: its bottom middle goes just as far.
		word.setPosition( { x: 300, y: 200, space: 'viewport' } );
		expect( pivot().x - unscaled.x ).toBeCloseTo( -200 );
		expect( pivot().y - unscaled.y ).toBeCloseTo( 300 );

		// A move starts from there too: no jump on its first tick.
		word.moveTo( { x: 600, y: 200, space: 'viewport' }, { duration: 1 } );
		expect( pivot().x - unscaled.x ).toBeCloseTo( -200 );
		expect( pivot().y - unscaled.y ).toBeCloseTo( 300 );

	} );

} );
