import { afterEach, expect, test } from 'bun:test';

import { font, fontTexture } from './core-fixtures.js';
import { defineUI, type UIRuntime } from '../src/declarative/index.js';
import { registerMSDFText } from '../src/declarative/msdf/index.js';

registerMSDFText( { groupFont: { family: font as never, texture: fontTexture as never } } );

const mounted: UIRuntime[] = [];
afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

test( 'groupOpacity fades a node and everything in it, nested groups multiplying', async () => {

	const ui = defineUI( {
		type: 'Panel', style: { width: '100%', height: '100%' },
		children: [ {
			type: 'Panel', id: 'card', style: { width: 400, height: 400, groupOpacity: 0.5 },
			animation: { show: { to: { groupOpacity: 1 }, duration: 0 }, half: { to: { groupOpacity: 0.5 }, duration: 0 } },
			children: [
				{ type: 'Panel', id: 'box', style: { width: 100, height: 100, backgroundColor: '#fff', opacity: 0.8 } },
				{
					type: 'Panel', id: 'inner', style: { width: 200, height: 100, groupOpacity: 0.5 },
					children: [ { type: 'Text', id: 'label', text: 'HI', style: { width: 100, height: 40, fontFamily: 'groupFont' } } ],
				},
			],
		} ],
	} );
	mounted.push( ui );
	const canvas = { getBoundingClientRect: () => ( { left: 0, top: 0, width: 1000, height: 1000 } ), addEventListener() {}, removeEventListener() {} };
	await ui.mount( { renderer: { domElement: canvas, clearDepth() {}, render() {} } as never, designWidth: 1000, designHeight: 1000 } );

	type Parts = { backgroundUniforms: { u_opacity: { value: number } }; children: ( { isText?: boolean; textUniforms: { u_opacity: { value: number } } } )[] };
	const box = ui.get( 'box' )!.block as unknown as Parts;
	const label = ( ui.get( 'label' )!.block as unknown as Parts ).children.find( child => child.isText )!;

	ui.render();
	ui.render();
	// Twice: its own value times the group's, not times it again.
	expect( box.backgroundUniforms.u_opacity.value ).toBeCloseTo( 0.4 );
	expect( label.textUniforms.u_opacity.value ).toBeCloseTo( 0.25 );

	ui.element( 'card' ).animate( 'show' );
	ui.render();
	expect( box.backgroundUniforms.u_opacity.value ).toBeCloseTo( 0.8 );
	expect( label.textUniforms.u_opacity.value ).toBeCloseTo( 0.5 );

	// Its own opacity changed meanwhile: the group takes the new one.
	ui.element( 'card' ).animate( 'half' );
	ui.root.setStyle( 'box', { opacity: 0.6 } );
	ui.render();
	expect( box.backgroundUniforms.u_opacity.value ).toBeCloseTo( 0.3 );

} );
