import { afterEach, expect, test } from 'bun:test';

import './core-fixtures.js';
import { defineUI, type UIRuntime } from '../src/declarative/index.js';
import { UIShadow } from '../src/declarative/shadow.js';

const mounted: UIRuntime[] = [];
afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

async function mount() {

	const ui = defineUI( {
		type: 'Panel', style: { width: '100%', height: '100%' },
		children: [ {
			type: 'Panel', id: 'card',
			style: {
				width: 200, height: 100, borderRadius: 12, opacity: 0.5,
				shadowColor: '#ff0000', shadowOpacity: 0.4, shadowRadius: 10, shadowSpread: 5, shadowOffset: { width: 3, height: 6 },
			},
			responsive: { landscape: { shadowColor: undefined, shadowOpacity: undefined, shadowRadius: undefined, shadowSpread: undefined, shadowOffset: undefined } },
		} ],
	} );
	mounted.push( ui );
	await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 2000, s: 2 } } );
	return ui;

}

test( 'a shadow sits under its node: its size, its fall, drawn just before it, fading with it', async () => {

	const ui = await mount();
	const block = ui.get( 'card' )!.block;
	const shadow = block.children.find( child => child instanceof UIShadow ) as UIShadow;
	expect( shadow ).toBeDefined();
	expect( shadow.visible ).toBeTrue();
	// 400 × 200 at 2 units a design px, 10 bigger every side, then 20 of fade each side.
	expect( shadow.scale.x ).toBeCloseTo( 400 + 20 + 40 );
	expect( shadow.scale.y ).toBeCloseTo( 200 + 20 + 40 );
	expect( shadow.position.x ).toBeCloseTo( 6 );
	expect( shadow.position.y ).toBeCloseTo( -12 );
	expect( shadow.renderOrder ).toBe( ( block.userData.uiRenderOrder as number ) - 0.5 );

	shadow.onBeforeRender( ...( [] as unknown as Parameters<typeof shadow.onBeforeRender> ) );
	expect( shadow.material.uniforms.u_opacity!.value ).toBeCloseTo( 0.4 * 0.5 );

	// A breakpoint without one: hidden.
	ui.root.resize( { w: 2000, h: 1000, s: 2 } );
	expect( shadow.visible ).toBeFalse();

} );
