import { afterEach, expect, test } from 'bun:test';

import './core-fixtures.js';
import { defineUI, type UIRuntime } from '../src/declarative/index.js';

const mounted: UIRuntime[] = [];
afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

test( 'what a breakpoint alone sets goes back when it no longer applies', async () => {

	const ui = defineUI( {
		type: 'Panel', style: { width: '100%', height: '100%' },
		children: [ {
			type: 'Panel', id: 'box',
			style: { width: 200, height: 100, justifyContent: 'center' },
			responsive: { landscape: { padding: 20, paddingLeft: 40, justifyContent: 'flex-end', backgroundColor: '#ff0000' } },
		} ],
	} );
	mounted.push( ui );
	await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 500, s: 1 } } );
	const box = ui.get( 'box' )!.block as unknown as Record<string, unknown>;
	expect( box.padding ).toBe( 20 );
	expect( box.paddingLeft ).toBe( 40 );
	expect( box.justifyContent ).toBe( 'end' );

	ui.root.resize( { w: 500, h: 1000, s: 1 } );
	expect( box.padding ).toBeUndefined();
	expect( box.paddingLeft ).toBeUndefined();
	// Its own style's, not the breakpoint's.
	expect( box.justifyContent ).toBe( 'center' );
	expect( box.backgroundColor ).toBeUndefined();

	// And back again.
	ui.root.resize( { w: 1000, h: 500, s: 1 } );
	expect( box.paddingLeft ).toBe( 40 );

} );

test( 'setStyle lays out only the parent\'s subtree, and just as a full pass would', async () => {

	const ui = defineUI( {
		type: 'Panel', style: { width: '100%', height: '100%', flexDirection: 'column', justifyContent: 'center' },
		children: [
			{ type: 'Panel', id: 'far', style: { width: 100, height: 50 } },
			{
				type: 'Panel', id: 'row', style: { width: 600, height: 200, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
				children: [
					{ type: 'Panel', id: 'a', style: { width: 100, height: 80 } },
					{ type: 'Panel', id: 'b', style: { width: 100, height: 80 }, children: [ { type: 'Panel', id: 'inner', style: { width: '50%', height: 10 } } ] },
					{ type: 'Panel', id: 'badge', style: { position: 'absolute', right: 10, top: 10, width: 30, height: 30 } },
				],
			},
		],
	} );
	mounted.push( ui );
	await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
	const ids = [ 'far', 'row', 'a', 'b', 'inner', 'badge' ];
	const snapshot = () => ids.map( id => { const block = ui.get( id )!.block; return [ id, block.position.x, block.position.y, ( block as unknown as { width: number } ).width ]; } );

	const far = ui.get( 'far' )!.block;
	let farSets = 0;
	const set = far.set.bind( far );
	far.set = ( options => { farSets++; set( options ); } ) as typeof far.set;

	ui.root.setStyle( 'b', { width: 200, margin: 10 } );
	const partial = snapshot();
	expect( farSets ).toBe( 0 );
	expect( ( ui.get( 'inner' )!.block as unknown as { width: number } ).width ).toBeCloseTo( 100 );

	ui.root.resize( { w: 1000, h: 1000, s: 1 } );
	expect( snapshot() ).toEqual( partial );

} );
