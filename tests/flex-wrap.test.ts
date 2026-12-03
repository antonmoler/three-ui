import { afterEach, describe, expect, test } from 'bun:test';

import { defineUI, type UIRuntime } from '../src/declarative/index.js';

if ( typeof document === 'undefined' ) {

	const canvas = { width: 0, height: 0 };
	const context = { canvas, fillStyle: '', fillRect: () => undefined };
	Object.defineProperty( globalThis, 'document', {
		value: { createElement: () => ( { getContext: () => context } ) },
		configurable: true,
	} );

}

describe( 'flexWrap', () => {

	const mounted: UIRuntime[] = [];
	afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

	async function mount(box: Record<string, unknown>, count: number, item = { width: 100, height: 40 }) {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ {
				type: 'Panel', id: 'box', style: { flexDirection: 'row', flexWrap: 'wrap', width: 340, height: 200, ...box },
				children: Array.from( { length: count }, ( _, i ) => ( { type: 'Panel', id: `c${ i }`, style: item } ) ),
			} ],
		} );
		mounted.push( ui );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		return ( id: string ) => ui.get( id )!.block.position;

	}

	test( 'puts what does not fit on the next row, down from the top', async () => {

		// 340 wide, 100 each with a 10 gap: three to a row (320, from -170), the rest below.
		const at = await mount( { gap: 10, alignItems: 'flex-start' }, 5 );
		expect( at( 'c0' ).x ).toBeCloseTo( -120 );
		expect( at( 'c2' ).x ).toBeCloseTo( 100 );
		expect( at( 'c3' ).x ).toBeCloseTo( -120 );
		expect( at( 'c4' ).x ).toBeCloseTo( -10 );
		expect( at( 'c0' ).y ).toBeCloseTo( 80 );
		expect( at( 'c2' ).y ).toBeCloseTo( 80 );
		expect( at( 'c3' ).y ).toBeCloseTo( 30 );

	} );

	test( 'justifies each row on its own and centres the rows with alignItems', async () => {

		const at = await mount( { justifyContent: 'center', alignItems: 'center' }, 4, { width: 150, height: 40 } );
		// Two to a row (300 of 340), both rows centred; the two rows (80 high) in the middle of 200.
		expect( at( 'c0' ).x ).toBeCloseTo( -75 );
		expect( at( 'c1' ).x ).toBeCloseTo( 75 );
		expect( at( 'c0' ).y ).toBeCloseTo( 20 );
		expect( at( 'c2' ).y ).toBeCloseTo( -20 );

	} );

	test( 'wraps a column into further columns, left to right', async () => {

		const at = await mount( { flexDirection: 'column', alignItems: 'flex-start', width: 300, height: 100 }, 3, { width: 60, height: 40 } );
		expect( at( 'c0' ).x ).toBeCloseTo( -120 );
		expect( at( 'c1' ).x ).toBeCloseTo( -120 );
		expect( at( 'c2' ).x ).toBeCloseTo( -60 );
		expect( at( 'c0' ).y ).toBeCloseTo( 30 );
		expect( at( 'c2' ).y ).toBeCloseTo( 30 );

	} );

	test( 'lays out as one line when it all fits, and goes back to nowrap', async () => {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ { type: 'Panel', id: 'box', style: { flexDirection: 'row', flexWrap: 'wrap', width: 200, height: 100 }, children: [
				{ type: 'Panel', id: 'a', style: { width: 150, height: 40 } },
				{ type: 'Panel', id: 'b', style: { width: 150, height: 40 } },
			] } ],
		} );
		mounted.push( ui );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		expect( ui.get( 'b' )!.block.position.x ).toBeCloseTo( -25 );
		ui.root.setStyle( 'box', { flexWrap: 'nowrap' } );
		// One row again, running past the end.
		expect( ui.get( 'b' )!.block.position.x ).toBeCloseTo( 125 );
		expect( ui.get( 'b' )!.block.position.y ).toBeCloseTo( 0 );

	} );

} );
