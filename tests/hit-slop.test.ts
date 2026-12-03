import { afterEach, expect, test } from 'bun:test';

import './core-fixtures.js';
import { defineUI, type UIRuntime } from '../src/declarative/index.js';

const mounted: UIRuntime[] = [];
afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

test( 'hitSlop: a tap that far past its edges still hits it, per side, in design px', async () => {

	const ui = defineUI( {
		type: 'Panel', style: { width: '100%', height: '100%' },
		children: [ {
			type: 'Button', id: 'small',
			style: { position: 'absolute', width: 50, height: 20 },
			hitSlop: { bottom: 15, left: 10 },
			events: { press: () => undefined },
		} ],
	} );
	mounted.push( ui );
	// 2 units a design px: the button is 100 × 40 about the middle, its slop 30 below and 20 left.
	await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 2 } } );
	const hits = ( x: number, y: number ) => { const hit = ui.root.pointerDown( x, y ); ui.root.pointerUp( x, y ); return hit; };
	expect( hits( 0, -45 ) ).toBeTrue();
	expect( hits( 0, -55 ) ).toBeFalse();
	expect( hits( -65, 0 ) ).toBeTrue();
	expect( hits( -75, 0 ) ).toBeFalse();
	// No slop above or to the right.
	expect( hits( 0, 25 ) ).toBeFalse();
	expect( hits( 55, 0 ) ).toBeFalse();

} );
