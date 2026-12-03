import { afterEach, describe, expect, test } from 'bun:test';

import { font, fontTexture } from './core-fixtures.js';
import { defineUI, type UIRuntime, type UINode } from '../src/declarative/index.js';
import { registerMSDFText } from '../src/declarative/msdf/index.js';

registerMSDFText( { spacingFont: { family: font as never, texture: fontTexture as never } } );

const mounted: UIRuntime[] = [];
afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

async function mount(children: UINode[], style: UINode['style'] = {}) {

	const ui = defineUI( { type: 'Panel', style: { width: 400, height: 200, ...style }, children } );
	mounted.push( ui );
	await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
	return ui;

}

describe( 'one side\'s padding or margin', () => {

	test( 'uneven padding moves the content off the middle, on both axes', async () => {

		const ui = await mount( [ { type: 'Panel', id: 'child', style: { width: 100, height: 50 } } ],
			{ justifyContent: 'center', alignItems: 'center', paddingLeft: 100, paddingTop: 40 } );
		const child = ui.get( 'child' )!.block;
		// The content box is 100..400 across and 40..200 down: its middle is 50 right and 20 down.
		expect( child.position.x ).toBeCloseTo( 50 );
		expect( child.position.y ).toBeCloseTo( -20 );

	} );

	test( 'a child\'s margins push along a row and across it', async () => {

		const ui = await mount( [
			{ type: 'Panel', id: 'first', style: { width: 100, height: 50, marginRight: 30, marginTop: 20 } },
			{ type: 'Panel', id: 'second', style: { width: 100, height: 50 } },
		], { flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'flex-start' } );
		const first = ui.get( 'first' )!.block, second = ui.get( 'second' )!.block;
		expect( first.position.x ).toBeCloseTo( -150 );
		// 30 to its right before the next one.
		expect( second.position.x - first.position.x ).toBeCloseTo( 130 );
		// 20 down from the top; the other one at the top.
		expect( first.position.y ).toBeCloseTo( 100 - 20 - 25 );
		expect( second.position.y ).toBeCloseTo( 100 - 25 );

	} );

	test( 'one side over the all-sides value', async () => {

		const ui = await mount( [ { type: 'Panel', id: 'child', style: { width: 100, height: 50 } } ],
			{ flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'flex-start', padding: 10, paddingLeft: 60 } );
		const child = ui.get( 'child' )!.block;
		expect( child.position.x ).toBeCloseTo( -200 + 60 + 50 );
		expect( child.position.y ).toBeCloseTo( 100 - 10 - 25 );

	} );

} );

describe( 'textBoxEdge', () => {

	async function glyphY(edge: 'line' | 'cap', justifyContent: 'center' | 'flex-start' | 'flex-end' = 'center') {

		const ui = await mount( [ {
			type: 'Text', id: 'label', text: 'H',
			style: { width: 200, height: 100, fontSize: 42, fontFamily: 'spacingFont', textBoxEdge: edge, justifyContent },
		} ] );
		const block = ui.get( 'label' )!.block as unknown as { lines: { y: number; [ index: number ]: { offsetY: number } }[] };
		return block.lines[ 0 ]![ 0 ]!.offsetY;

	}

	// The test font's 'H': 4 below the top of its 50-high line, 30 high; at size 42, one unit to a unit.
	test( 'centres the capitals, not the line box', async () => {

		// Capitals 4..34 down a line centred at 25: their middle is 6 above it, so they go 6 down.
		expect( await glyphY( 'cap' ) - await glyphY( 'line' ) ).toBeCloseTo( -6 );

	} );

	test( 'at the top, the capitals touch it; at the bottom, the baseline does', async () => {

		expect( await glyphY( 'cap', 'flex-start' ) - await glyphY( 'line', 'flex-start' ) ).toBeCloseTo( 4, 1 );
		expect( await glyphY( 'cap', 'flex-end' ) - await glyphY( 'line', 'flex-end' ) ).toBeCloseTo( -16, 1 );

	} );

} );
