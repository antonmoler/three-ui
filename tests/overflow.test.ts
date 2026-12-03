import { afterEach, describe, expect, test } from 'bun:test';

import './core-fixtures.js';
import { defineUI, type UINode, type UIRuntime } from '../src/declarative/index.js';

describe( 'overflow: hidden', () => {

	const mounted: UIRuntime[] = [];
	afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

	// A 100 × 100 window (padding 10) at the middle, a 300-wide button through it.
	const tree = (): UINode => ( {
		type: 'Panel', style: { width: '100%', height: '100%' },
		children: [ {
			type: 'Panel', id: 'window', style: { position: 'absolute', width: 100, height: 100, padding: 10, overflow: 'hidden' },
			children: [ { type: 'Button', id: 'wide', style: { width: 300, height: 40 }, events: { press: () => undefined } } ],
		} ],
	} );

	async function mount() {

		const ui = defineUI( tree() );
		mounted.push( ui );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		ui.scene.updateMatrixWorld( true );
		return ui;

	}

	test( 'clips its children to its content box, and stops when it is visible again', async () => {

		const ui = await mount();
		const wide = ui.get( 'wide' )!.block;
		expect( ui.get( 'window' )!.block.getHiddenOverflow() ).toBeTrue();
		const planes = wide.getClippingPlanes();
		expect( planes ).toHaveLength( 4 );
		// Inside the padding: 40 from the middle each way.
		expect( planes.map( plane => plane.constant ).sort() ).toEqual( [ 40, 40, 40, 40 ] );

		ui.root.setStyle( 'window', { overflow: 'visible' } );
		expect( ui.get( 'window' )!.block.getHiddenOverflow() ).toBeFalse();
		expect( wide.getClippingPlanes() ).toHaveLength( 0 );

	} );

	test( 'a tap on the part cut off misses', async () => {

		const ui = await mount();
		const hits = ( x: number, y: number ) => { const hit = ui.root.pointerDown( x, y ); ui.root.pointerUp( x, y ); return hit; };
		expect( hits( 30, 0 ) ).toBeTrue();
		expect( hits( 45, 0 ) ).toBeFalse();
		expect( hits( 120, 0 ) ).toBeFalse();
		ui.root.setStyle( 'window', { overflow: 'visible' } );
		expect( hits( 120, 0 ) ).toBeTrue();

	} );

	test( 'turns clipping on in the renderer it draws with', async () => {

		const ui = defineUI( tree() );
		mounted.push( ui );
		const renderer = {
			localClippingEnabled: false,
			domElement: { getBoundingClientRect: () => ( { left: 0, top: 0, width: 1000, height: 1000 } ), addEventListener() {}, removeEventListener() {} },
			clearDepth() {}, render() {},
		};
		await ui.mount( { renderer: renderer as never, designWidth: 1000, designHeight: 1000 } );
		ui.render();
		expect( renderer.localClippingEnabled ).toBeTrue();

	} );

} );
