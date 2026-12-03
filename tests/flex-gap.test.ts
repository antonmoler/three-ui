import { afterEach, describe, expect, test } from 'bun:test';
import { Scene } from 'three';

import Block from '../src/components/Block.js';
import UpdateManager from '../src/components/core/UpdateManager.js';
import { createUI, type UIRoot } from '../src/declarative/index.js';

if ( typeof document === 'undefined' ) {

	const canvas = { width: 0, height: 0 };
	const context = { canvas, fillStyle: '', fillRect: () => undefined };
	Object.defineProperty( globalThis, 'document', {
		value: { createElement: () => ( { getContext: () => context } ) },
		configurable: true,
	} );

}

function column(options: ConstructorParameters<typeof Block>[0]): { root: Block; a: Block; b: Block; c: Block } {

	const root = new Block( { width: 400, height: 400, contentDirection: 'column', justifyContent: 'center', ...options } );
	const a = new Block( { width: 100, height: 40 } );
	const b = new Block( { width: 100, height: 60 } );
	const c = new Block( { width: 100, height: 40 } );
	root.add( a, b, c );
	UpdateManager.update();
	return { root, a, b, c };

}

describe( 'flex gap', () => {

	test( 'spaces column children by gap, centred as one group', () => {

		const { a, b, c } = column( { gap: 20 } );
		// 40 + 20 + 60 + 20 + 40 = 180 tall, centred: from +90 down to −90.
		expect( a.position.y ).toBeCloseTo( 70 );
		expect( b.position.y ).toBeCloseTo( 0 );
		expect( c.position.y ).toBeCloseTo( -70 );

	} );

	test( 'adds to margins, and only between children', () => {

		const { root, a, c } = column( { gap: 10, justifyContent: 'start' } );
		a.set( { margin: 5 } );
		UpdateManager.update();
		// Top edge at +200: a's margin, then a.
		expect( a.position.y ).toBeCloseTo( 200 - 5 - 20 );
		// a (50 with margins) + gap + b (60) + gap + c's top margin 0 → c's top at 200 − 130.
		expect( c.position.y ).toBeCloseTo( 200 - 130 - 20 );
		expect( root.getChildrenSideSum( 'height' ) ).toBeCloseTo( 50 + 60 + 40 + 2 * 10 );

	} );

	test( 'works along rows, and space-between still fills the line', () => {

		const root = new Block( { width: 400, height: 100, contentDirection: 'row', justifyContent: 'start', gap: 30 } );
		const a = new Block( { width: 100, height: 40 } );
		const b = new Block( { width: 100, height: 40 } );
		root.add( a, b );
		UpdateManager.update();
		expect( a.position.x ).toBeCloseTo( -150 );
		expect( b.position.x ).toBeCloseTo( -150 + 100 + 30 );

		root.set( { justifyContent: 'space-between' } );
		UpdateManager.update();
		expect( a.position.x ).toBeCloseTo( -150 );
		expect( b.position.x ).toBeCloseTo( 150 );

	} );

	test( 'changing gap relayouts the children', () => {

		const { root, a, c } = column( { gap: 0 } );
		expect( a.position.y ).toBeCloseTo( 50 );
		root.set( { gap: 40 } );
		UpdateManager.update();
		expect( a.position.y ).toBeCloseTo( 90 );
		expect( c.position.y ).toBeCloseTo( -90 );

	} );

} );

describe( 'declarative flex gap', () => {

	const mounted: UIRoot[] = [];
	afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.destroy(); } );

	test( 'scales numeric gap and resolves a percentage of the main axis', async () => {

		const ui = createUI( {
			type: 'Panel',
			style: { width: '100%', height: '100%' },
			children: [
				{
					type: 'Panel', id: 'stack',
					style: { position: 'absolute', width: 200, height: 300, flexDirection: 'column', justifyContent: 'center', gap: 10 },
					children: [
						{ type: 'Panel', id: 'first', style: { width: 50, height: 20 } },
						{ type: 'Panel', id: 'second', style: { width: 50, height: 20 } },
					],
				},
				{
					type: 'Panel', id: 'line',
					style: { position: 'absolute', width: 200, height: 50, flexDirection: 'row', justifyContent: 'flex-start', gap: '10%' },
					children: [
						{ type: 'Panel', id: 'left', style: { width: 50, height: 20 } },
						{ type: 'Panel', id: 'right', style: { width: 50, height: 20 } },
					],
				},
			],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 1000, h: 1000, s: 2 } } );
		UpdateManager.update();

		// s = 2: children 40 tall, gap 20, centred → ±30.
		const first = ui.find( 'first' )!.block, second = ui.find( 'second' )!.block;
		expect( first.position.y - second.position.y ).toBeCloseTo( 60 );
		expect( first.position.y ).toBeCloseTo( 30 );
		// 10% of the row's own 400 px width.
		const left = ui.find( 'left' )!.block, right = ui.find( 'right' )!.block;
		expect( right.position.x - left.position.x ).toBeCloseTo( 100 + 40 );

	} );

} );
