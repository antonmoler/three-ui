import { describe, expect, test } from 'bun:test';
import { Color, FileLoader, Group, Object3D, Plane, Texture, Vector3, type Mesh } from 'three';

import { FONT_NAME, font, fontTexture, makeFont, textBlock } from './core-fixtures.js';
import Block from '../src/components/Block.js';
import FontLibrary from '../src/components/core/FontLibrary.js';
import UpdateManager, { type UpdatableComponent } from '../src/components/core/UpdateManager.js';
import deepDelete from '../src/utils/deepDelete.js';
import Text from '../src/text/msdf/Text.js';
import { textAlign } from '../src/utils/inline-layout/TextAlign.js';
import type { Glyph, Line } from '../src/utils/inline-layout/types.js';

function scoreTree(): { root: Block; a: Block; b: Block; label: Text } {

	const root = textBlock( { width: 600, height: 300, contentDirection: 'row', justifyContent: 'space-between', fontSize: 16 } );
	const a = new Block( { width: 120, height: 80 } );
	const b = new Block( { width: 160, height: 120 } );
	const label = new Text( { content: 'Score 1234' } );
	b.add( label );
	root.add( a, b );
	UpdateManager.update();
	return { root, a, b, label };

}

describe( 'incremental layout', () => {

	test( 'a sibling change does not rebuild text geometry elsewhere', () => {

		const { a, b, label } = scoreTree();
		const geometry = label.textContent!.geometry;
		const bX = b.position.x;

		a.set( { width: 200 } );
		UpdateManager.update();

		expect( label.textContent!.geometry ).toBe( geometry );
		// but the sibling did move (space-between)
		expect( b.position.x ).toBe( bX );
		a.set( { margin: 20 } );
		UpdateManager.update();
		expect( label.textContent!.geometry ).toBe( geometry );

	} );

	test( 'a content change rebuilds only that text, disposing the old geometry but never the font material', () => {

		const { label } = scoreTree();
		const material = label.getFontMaterial();
		const geometry = label.textContent!.geometry;
		let geometryDisposed = 0, materialDisposed = 0;
		geometry.addEventListener( 'dispose', () => geometryDisposed++ );
		material.addEventListener( 'dispose', () => materialDisposed++ );

		label.set( { content: 'Score 99' } );
		UpdateManager.update();

		expect( label.textContent!.geometry ).not.toBe( geometry );
		expect( label.textContent!.material ).toBe( material );
		expect( geometryDisposed ).toBe( 1 );
		expect( materialDisposed ).toBe( 0 );
		expect( label.children.filter( child => ( child as Mesh ).isMesh ) ).toHaveLength( 1 );

	} );

	test( 'set() with unchanged values (and equal colors) requests nothing', () => {

		const { b, label } = scoreTree();
		b.set( { backgroundColor: new Color( 0x123456 ) } );
		UpdateManager.update();
		expect( UpdateManager.dirty ).toBeFalse();

		label.set( { fontFamily: FONT_NAME } );
		UpdateManager.update();

		b.set( { width: 160, backgroundColor: new Color( 0x123456 ) } );
		label.set( { content: 'Score 1234', fontFamily: FONT_NAME } );
		expect( UpdateManager.dirty ).toBeFalse();

	} );

	test( 'own-only properties update only that component', () => {

		const { b, label } = scoreTree();
		b.set( { backgroundOpacity: 0.3 } );
		expect( UpdateManager.requestedUpdates[ b.id ]?.updateInner ).toBeTrue();
		expect( UpdateManager.requestedUpdates[ label.id ] ).toBeUndefined();
		UpdateManager.update();

		// inherited ones reach the texts below
		b.set( { fontOpacity: 0.3 } );
		expect( UpdateManager.requestedUpdates[ label.id ]?.updateInner ).toBeTrue();
		UpdateManager.update();
		expect( label.textUniforms.u_opacity.value ).toBe( 0.3 );

	} );

} );

describe( 'update manager bookkeeping', () => {

	test( 'only roots are tracked; detached and cleared components are dropped', () => {

		const { root, b } = scoreTree();
		expect( UpdateManager.components.has( root as unknown as UpdatableComponent ) ).toBeTrue();
		expect( UpdateManager.components.has( b as unknown as UpdatableComponent ) ).toBeFalse();

		const scene = new Group();
		scene.add( root );
		expect( UpdateManager.components.has( root as unknown as UpdatableComponent ) ).toBeTrue();
		scene.remove( root );
		expect( UpdateManager.components.has( root as unknown as UpdatableComponent ) ).toBeFalse();

		b.set( { width: 10 } );
		root.clear();
		expect( UpdateManager.requestedUpdates[ b.id ] ).toBeUndefined();

	} );

	test( 'clear() keeps the shared frame geometry and forgets fonts', () => {

		const { root, label } = scoreTree();
		const other = new Block( { width: 1, height: 1 } );
		expect( root.frame.geometry ).toBe( other.frame.geometry );
		expect( root.frame.castShadow ).toBeFalse();
		let disposed = 0;
		root.frame.geometry.addEventListener( 'dispose', () => disposed++ );
		root.clear();
		expect( disposed ).toBe( 0 );
		expect( FontLibrary.getFontOf( label as never ) ).toBeUndefined();

	} );

	test( 'deepDelete removes every child', () => {

		const parent = new Object3D();
		for ( let i = 0; i < 5; i++ ) parent.add( new Object3D() );
		deepDelete( parent );
		expect( parent.children ).toHaveLength( 0 );

	} );

} );

describe( 'clipping planes', () => {

	test( 'nothing to clip: no plane computation, one empty array kept', () => {

		const { b } = scoreTree();
		let calls = 0;
		const original = b.getClippingPlanes.bind( b );
		b.getClippingPlanes = () => {

			calls++;
			return original();

		};
		b.updateClippingPlanes();
		const planes = b.clippingPlanes;
		b.updateClippingPlanes();
		expect( calls ).toBe( 0 );
		expect( planes ).toEqual( [] );
		expect( b.clippingPlanes ).toBe( planes );
		expect( b.frame.material ).toHaveProperty( 'clippingPlanes', planes );

	} );

	test( 'hidden overflow: planes set once, kept while unchanged', () => {

		const { root, b } = scoreTree();
		root.set( { hiddenOverflow: true } );
		UpdateManager.update();
		root.updateMatrixWorld( true );
		b.updateClippingPlanes();
		const planes = b.clippingPlanes!;
		expect( planes ).toHaveLength( 4 );
		expect( planes[ 0 ] ).toBeInstanceOf( Plane );
		b.updateClippingPlanes();
		expect( b.clippingPlanes ).toBe( planes );

		root.position.x = 5;
		root.updateMatrixWorld( true );
		b.updateClippingPlanes();
		expect( b.clippingPlanes ).not.toBe( planes );
		expect( b.clippingPlanes![ 2 ]!.normal ).toEqual( new Vector3( 1, 0, 0 ) );

	} );

} );

describe( 'fonts', () => {

	test( 'no glyph mesh until the atlas is there; then built, with it', () => {

		const block = new Block( { width: 300, height: 100, fontFamily: font } );
		const label = new Text( { content: 'Waiting' } );
		block.add( label );
		UpdateManager.update();
		expect( label.textContent ).toBeUndefined();

		const atlas = new Texture();
		atlas.image = { width: 512, height: 512 };
		block.set( { fontTexture: atlas } );
		UpdateManager.update();
		expect( label.textContent ).toBeDefined();
		expect( label.textUniforms.u_texture.value ).toBe( atlas );

	} );

	test( 'a URL font arriving late does not replace a font set after it', () => {

		const original = FileLoader.prototype.load;
		let deliver: ( ( text: string ) => void ) | undefined;
		FileLoader.prototype.load = function ( _url: string, onLoad?: ( data: string ) => void ) {

			deliver = onLoad as ( text: string ) => void;
			return undefined as never;

		} as typeof original;
		try {

			const label = new Text( { content: 'x', fontFamily: 'late-font.json', fontTexture: fontTexture } );
			const replacement = makeFont();
			label.set( { fontFamily: replacement } );
			deliver!( JSON.stringify( makeFont() ) );
			expect( label.getFontFamily() ).toBe( replacement );

		} finally {

			FileLoader.prototype.load = original;

		}

	} );

} );

describe( 'frame culling', () => {

	test( 'a fully transparent frame is not drawn; it comes back with opacity or a border', () => {

		const block = new Block( { width: 10, height: 10, backgroundOpacity: 0 } );
		UpdateManager.update();
		expect( block.frame.visible ).toBeFalse();

		block.set( { borderWidth: 1, borderOpacity: 1 } );
		UpdateManager.update();
		expect( block.frame.visible ).toBeTrue();

		block.set( { borderWidth: 0 } );
		UpdateManager.update();
		expect( block.frame.visible ).toBeFalse();

		block.set( { backgroundOpacity: 0.5 } );
		UpdateManager.update();
		expect( block.frame.visible ).toBeTrue();

	} );

	test( 'a frame the app hid stays hidden', () => {

		const block = new Block( { width: 10, height: 10, backgroundOpacity: 0 } );
		block.frame.visible = false;
		UpdateManager.update();
		block.set( { backgroundOpacity: 1 } );
		UpdateManager.update();
		expect( block.frame.visible ).toBeFalse();

	} );

} );

describe( 'text layout fixes', () => {

	test( 'best fit ends on a size that fits, close to the box', () => {

		for ( const bestFit of [ 'shrink', 'grow', 'auto' ] ) {

			const block = textBlock( { width: 300, height: 120, padding: 10, bestFit, fontSize: 20, interLine: 0 } );
			block.add( new Text( { content: 'Some words to fit into the box, more words, and more.' } ) );
			UpdateManager.update();
			const inner = 120 - 20;
			const height = Math.abs( block.lines!.height );
			expect( height ).toBeLessThanOrEqual( inner );
			if ( bestFit !== 'shrink' ) expect( height ).toBeGreaterThan( inner * 0.8 );

		}

	} );

	test( 'justify keeps going after a line that cannot be justified', () => {

		const glyph = (char: string, offsetX: number): Glyph => ( { glyph: char, offsetX, offsetY: 0, width: 10, height: 10 } );
		const line = (glyphs: Glyph[], width: number): Line => Object.assign( glyphs, { width, height: 10, x: 0, y: 0, lineHeight: 10, lineBase: 10 } );
		const lines = [
			line( [ glyph( 'a', 0 ), glyph( 'b', 10 ), glyph( 'c', 20 ), glyph( 'd', 30 ) ], 40 ), // full: nothing to spread
			line( [ glyph( 'e', 0 ), glyph( ' ', 10 ), glyph( 'f', 20 ) ], 30 ),
			line( [ glyph( 'g', 0 ) ], 10 ),
		];
		textAlign( lines, 'justify', 40 );
		// the second line was still justified: 'f' pushed to the right edge
		const f = lines[ 1 ]![ 2 ]!;
		expect( f.offsetX + f.width ).toBe( 20 );

	} );

} );
