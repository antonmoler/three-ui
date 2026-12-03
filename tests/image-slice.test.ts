import { afterEach, expect, test } from 'bun:test';
import { Texture } from 'three';

import './core-fixtures.js';
import { defineUI, type UIRuntime } from '../src/declarative/index.js';

const mounted: UIRuntime[] = [];
afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

function texture(width: number, height: number): Texture {

	const result = new Texture();
	result.image = { width, height };
	return result;

}

test( 'imageSlice draws an image 9-sliced: its insets and corner scale reach the shader', async () => {

	const ui = defineUI( {
		type: 'Panel', style: { width: '100%', height: '100%' },
		children: [ {
			type: 'Image', id: 'plate', image: texture( 120, 60 ),
			style: { width: 400, height: 100, imageSlice: [ 10, 20, 30, 40 ], imageSliceScale: 0.5 },
		} ],
	} );
	mounted.push( ui );
	await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 2 } } );
	const block = ui.get( 'plate' )!.block as unknown as {
		updateBackgroundMaterial(): void;
		backgroundUniforms: { u_backgroundMapping: { value: number }; u_slice: { value: { toArray(): number[] } }; u_sliceScale: { value: number } };
	};
	block.updateBackgroundMaterial();
	expect( block.backgroundUniforms.u_backgroundMapping.value ).toBe( 3 );
	expect( block.backgroundUniforms.u_slice.value.toArray() ).toEqual( [ 10, 20, 30, 40 ] );
	// Half a design px per image pixel, at 2 units per design px.
	expect( block.backgroundUniforms.u_sliceScale.value ).toBe( 1 );

} );
