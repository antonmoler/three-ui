import { BufferAttribute, BufferGeometry, Mesh } from 'three';

import type { Glyph } from '../../utils/inline-layout/types';
import type { FontChar, FontJSON } from '../../components/core/font-types';

/** Each font's chars by character, built once (a font's `chars` is a list). */
const charMaps = new WeakMap<FontJSON, Map<string, FontChar>>();

/** The font's glyph for `char`, if it has one. */
export function getFontChar(font: FontJSON, char: string): FontChar | undefined {

	let map = charMaps.get( font );
	if ( !map ) {

		map = new Map();
		// first entry wins, as Array.find did
		for ( const charOBJ of font.chars ) if ( !map.has( charOBJ.char ) ) map.set( charOBJ.char, charOBJ );
		charMaps.set( font, map );

	}
	return map.get( char );

}

const WHITESPACE = /\s/;

/**

Job:
- Computing glyphs dimensions according to this component's font and content
- Create the text Mesh (one quad per visible glyph, see buildGlyphGeometry)

Knows:
- The Text component for which it creates Meshes
- The parameters of the text mesh it must return

 */

export interface GlyphDimensionOptions {
	font: FontJSON;
	fontSize: number;
	glyph: string;
}

export interface GlyphDimensions {
	width: number;
	height: number;
	anchor: number;
	xadvance: number;
	xoffset: number;
}

function getGlyphDimensions(options: GlyphDimensionOptions): GlyphDimensions {

	const FONT = options.font;

	const FONT_SIZE = options.fontSize;

	const GLYPH = options.glyph;

	const SCALE_MULT = FONT_SIZE / FONT.info.size;

	//

	const charOBJ = getFontChar( FONT, GLYPH );

	let width = charOBJ ? charOBJ.width * SCALE_MULT : FONT_SIZE / 3;

	let height = charOBJ ? charOBJ.height * SCALE_MULT : 0;

	// handle exported whitespaces
	if ( width === 0 ) {

		// if this whitespaces in is the charset, use its xadvance value
		// or fallback to fontSize
		width = charOBJ ? charOBJ.xadvance * SCALE_MULT : FONT_SIZE;

	}


	if ( height === 0 ) height = FONT_SIZE * 0.7;

	if ( GLYPH === String.fromCharCode( 10 ) ) width = 0;

	const xadvance = charOBJ ? charOBJ.xadvance * SCALE_MULT : width;
	const xoffset = charOBJ ? charOBJ.xoffset * SCALE_MULT : 0;

	// world-space length between lowest point and the text cursor position
	// const anchor = charOBJ ? ( ( charOBJ.yoffset + charOBJ.height - FONT.common.base ) * FONT_SIZE ) / FONT.common.lineHeight : 0;

	const anchor = charOBJ ? charOBJ.yoffset * SCALE_MULT : 0;

	// console.log( lineHeight )

	return {
		// lineHeight,
		width,
		height,
		anchor,
		xadvance,
		xoffset
	};

}


/**
 * Try to find the kerning amount of a
 */
function getGlyphPairKerning(font: FontJSON, glyphPair: string): number {

	const KERNINGS = font._kernings!;
	return KERNINGS[ glyphPair ] ? KERNINGS[ glyphPair ] : 0;

}


//

/** The minimal shape `buildText` needs from `this` (a Text component instance). */
export interface TextBuildContext {
	inlines: Glyph[];
	getFontFamily(): string | FontJSON | null;
	getFontMaterial(): THREE_ShaderMaterialLike;
}

// Kept as a tiny local alias instead of importing MaterialManager's type
// directly, to avoid this content-layer file depending on the mixin layer.
type THREE_ShaderMaterialLike = ConstructorParameters<typeof Mesh>[ 1 ];

/**
 * One geometry for all the visible glyphs of a text: a quad per glyph, at its laid
 * out offset, its UVs mapping the glyph's cell of the MSDF atlas. Whitespace has no quad.
 * Vertex order per quad: top-left, top-right, bottom-left, bottom-right (as PlaneGeometry).
 */
export function buildGlyphGeometry(inlines: readonly Glyph[], font: FontJSON): BufferGeometry {

	const quads: { inline: Glyph; charOBJ: FontChar }[] = [];
	for ( const inline of inlines ) {

		const char = inline.glyph!;
		if ( WHITESPACE.test( char ) ) continue;
		const charOBJ = getFontChar( font, char );
		if ( !charOBJ ) {

			console.error( `The character '${ char }' is not included in the font characters set.` );
			continue;

		}
		quads.push( { inline, charOBJ } );

	}

	const count = quads.length;
	const positions = new Float32Array( count * 12 );
	const uvs = new Float32Array( count * 8 );
	const indices = count * 4 > 65535 ? new Uint32Array( count * 6 ) : new Uint16Array( count * 6 );
	const scaleW = font.common.scaleW!;
	const scaleH = font.common.scaleH!;

	for ( let q = 0; q < count; q++ ) {

		const { inline, charOBJ } = quads[ q ]!;
		const x0 = inline.offsetX, x1 = x0 + inline.width;
		const y0 = inline.offsetY, y1 = y0 + inline.height;
		positions.set( [ x0, y1, 0, x1, y1, 0, x0, y0, 0, x1, y0, 0 ], q * 12 );

		const uMin = charOBJ.x! / scaleW;
		const uMax = ( charOBJ.x! + charOBJ.width ) / scaleW;
		const vMin = 1 - ( ( charOBJ.y! + charOBJ.height ) / scaleH );
		const vMax = 1 - ( charOBJ.y! / scaleH );
		uvs.set( [ uMin, vMax, uMax, vMax, uMin, vMin, uMax, vMin ], q * 8 );

		const v = q * 4;
		indices.set( [ v, v + 2, v + 1, v + 2, v + 3, v + 1 ], q * 6 );

	}

	const geometry = new BufferGeometry();
	geometry.setIndex( new BufferAttribute( indices, 1 ) );
	geometry.setAttribute( 'position', new BufferAttribute( positions, 3 ) );
	geometry.setAttribute( 'uv', new BufferAttribute( uvs, 2 ) );
	return geometry;

}

/**
 * Creates the text mesh: the glyphs geometry, with this component's font material.
 * @private
 */
function buildText(this: TextBuildContext): Mesh {

	return new Mesh( buildGlyphGeometry( this.inlines, this.getFontFamily() as FontJSON ), this.getFontMaterial() );

}

//

export default {
	getGlyphDimensions,
	getGlyphPairKerning,
	buildText
};
