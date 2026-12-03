import { afterEach, describe, expect, test } from 'bun:test';
import { Vector3 } from 'three';

import { defineUI, type UIRuntime } from '../src/declarative/index.js';

if ( typeof document === 'undefined' ) {

	const canvas = { width: 0, height: 0 };
	const context = { canvas, fillStyle: '', fillRect: () => undefined };
	Object.defineProperty( globalThis, 'document', {
		value: { createElement: () => ( { getContext: () => context } ) },
		configurable: true,
	} );

}

describe( 'moving an element while it is scaled', () => {

	const mounted: UIRuntime[] = [];
	afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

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
		mounted.push( ui );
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

describe( 'an element placed by code', () => {

	const mounted: UIRuntime[] = [];
	afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

	async function mount() {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%', flexDirection: 'column', justifyContent: 'center' },
			children: [
				{ type: 'Panel', id: 'badge', style: { position: 'absolute', top: 10, left: 10, width: 40, height: 40 } },
				{ type: 'Panel', id: 'row', style: { width: 100, height: 40 } },
			],
		} );
		mounted.push( ui );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		return ui;

	}

	test( 'stays where it was put through a relayout, absolute or in the flow', async () => {

		const ui = await mount();
		const badge = ui.get( 'badge' )!.block, row = ui.get( 'row' )!.block;
		ui.element( 'badge' ).setPosition( { x: 700, y: 300, space: 'viewport' } );
		ui.element( 'row' ).setPosition( { x: 200, y: 800, space: 'viewport' } );
		const at = { badge: badge.position.clone(), row: row.position.clone() };

		// setStyle relayouts the whole tree; so does a resize.
		ui.root.setStyle( 'row', { width: 120 } );
		ui.root.resize( { w: 1000, h: 1000, s: 1 } );
		expect( badge.position.x ).toBeCloseTo( at.badge.x );
		expect( badge.position.y ).toBeCloseTo( at.badge.y );
		expect( row.position.x ).toBeCloseTo( at.row.x );
		expect( row.position.y ).toBeCloseTo( at.row.y );

	} );

	test( 'goes back to where its style puts it on resetPosition', async () => {

		const ui = await mount();
		const badge = ui.get( 'badge' )!.block;
		const styled = badge.position.clone();
		ui.element( 'badge' ).setPosition( { x: 700, y: 300, space: 'viewport' } );
		expect( badge.position.x ).not.toBeCloseTo( styled.x );
		ui.element( 'badge' ).resetPosition();
		expect( badge.position.x ).toBeCloseTo( styled.x );
		expect( badge.position.y ).toBeCloseTo( styled.y );

	} );

} );
