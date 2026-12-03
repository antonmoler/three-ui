import { Texture, type BufferGeometry, type Mesh, type Object3D } from 'three';

import Block from '../src/components/Block.js';
import FontLibrary from '../src/components/core/FontLibrary.js';
import type { FontJSON } from '../src/components/core/font-types.js';

if ( typeof document === 'undefined' ) {

	const canvas = { width: 0, height: 0 };
	const context = { canvas, fillStyle: '', fillRect: () => undefined };
	Object.defineProperty( globalThis, 'document', {
		value: { createElement: () => ( { getContext: () => context } ) },
		configurable: true,
	} );

}

const CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -,.!?$%';

/** A deterministic synthetic BMFont: per-glyph metrics derived from the char code. */
export function makeFont(): FontJSON {

	const chars = Array.from( CHARSET ).map( ( char, index ) => {

		const code = char.charCodeAt( 0 );
		const isSpace = char === ' ';
		const width = isSpace ? 0 : 18 + ( code % 7 ) * 3;
		return {
			char,
			id: code,
			index,
			x: ( index % 16 ) * 32,
			y: Math.floor( index / 16 ) * 48,
			width,
			height: isSpace ? 0 : 28 + ( code % 5 ),
			xoffset: isSpace ? 0 : code % 3,
			yoffset: 4 + ( code % 4 ),
			xadvance: isSpace ? 12 : width + 2,
		};

	} );
	return {
		info: { size: 42, charset: CHARSET },
		common: { lineHeight: 50, base: 40, scaleW: 512, scaleH: 512 },
		chars,
		kernings: [
			{ first: 'A'.charCodeAt( 0 ), second: 'V'.charCodeAt( 0 ), amount: -3 },
			{ first: 'T'.charCodeAt( 0 ), second: 'o'.charCodeAt( 0 ), amount: -2 },
			{ first: 'e'.charCodeAt( 0 ), second: 's'.charCodeAt( 0 ), amount: 0 },
		],
	};

}

export const FONT_NAME = 'core-test-font';
export const font = makeFont();
export const fontTexture = new Texture();
fontTexture.image = { width: 512, height: 512 };
FontLibrary.addFont( FONT_NAME, font, fontTexture );

const r = (v: number): number => {

	const rounded = Math.round( v * 1000 ) / 1000;
	return Object.is( rounded, -0 ) ? 0 : rounded;

};

/** Visible glyph quads of a text geometry (zero-area whitespace quads dropped). */
export function quads(geometry: BufferGeometry): number[][] {

	const position = geometry.getAttribute( 'position' );
	const uv = geometry.getAttribute( 'uv' );
	const index = geometry.getIndex();
	const result: number[][] = [];
	if ( !position ) return result;
	// Quads are 4 consecutive vertices (PlaneGeometry order: TL, TR, BL, BR).
	for ( let v = 0; v + 3 < position.count; v += 4 ) {

		const xs = [ 0, 1, 2, 3 ].map( i => position.getX( v + i ) );
		const ys = [ 0, 1, 2, 3 ].map( i => position.getY( v + i ) );
		const area = ( Math.max( ...xs ) - Math.min( ...xs ) ) * ( Math.max( ...ys ) - Math.min( ...ys ) );
		if ( area === 0 ) continue;
		const quad: number[] = [];
		for ( let i = 0; i < 4; i++ ) quad.push( r( xs[ i ]! ), r( ys[ i ]! ), r( position.getZ( v + i ) ), r( uv!.getX( v + i ) ), r( uv!.getY( v + i ) ) );
		result.push( quad );

	}
	// Index pattern check: every visible quad is two triangles over its 4 vertices.
	if ( index ) expect_( index.count % 6 === 0 );
	return result;

}

function expect_(ok: boolean): void {

	if ( !ok ) throw new Error( 'unexpected index layout' );

}

/** Plain-data dump of a UI tree's laid out state: positions, sizes, glyph quads. */
export function dump(root: Object3D): unknown {

	const out: unknown[] = [];
	root.traverse( ( node ) => {

		const ui = node as unknown as { isUI?: boolean; isText?: boolean; isBlock?: boolean; isInlineBlock?: boolean; size?: { x: number; y: number }; name: string; textContent?: Mesh; _fitFontSize?: number };
		if ( !ui.isUI ) return;
		const entry: Record<string, unknown> = {
			kind: ui.isText ? 'text' : ui.isInlineBlock ? 'inlineBlock' : 'block',
			name: node.name,
			pos: [ r( node.position.x ), r( node.position.y ), r( node.position.z ) ],
		};
		if ( ui.size ) entry.size = [ r( ui.size.x ), r( ui.size.y ) ];
		if ( ui._fitFontSize !== undefined ) entry.fit = r( ui._fitFontSize );
		if ( ui.isText ) {

			const mesh = node.children.find( child => ( child as Mesh ).isMesh ) as Mesh | undefined;
			entry.quads = mesh ? quads( mesh.geometry ) : null;

		}
		out.push( entry );

	} );
	return out;

}

export function textBlock(options: ConstructorParameters<typeof Block>[0]): Block {

	return new Block( { fontFamily: FONT_NAME, fontTexture: FONT_NAME as unknown as Texture, ...options } );

}
