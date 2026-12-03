import path from 'node:path';

import type { FontChar, FontJSON, FontKerning } from '../components/core/font-types.js';
import { loadSharp, writeFileAtomic } from './cache.js';
import { packAtlasPages } from './uiAtlasPlugin.js';

interface PlayCanvasChar {
	id: number;
	letter: string;
	x: number;
	y: number;
	width: number;
	height: number;
	map: number;
	xadvance: number;
	xoffset: number;
	yoffset: number;
}

interface PlayCanvasFontData {
	info: { face?: string; maps: { width: number; height: number }[] };
	chars: Record<string, PlayCanvasChar>;
	kerning?: Record<string, Record<string, number>>;
}

interface GeneratedTTFFont {
	font: FontJSON;
	width: number;
	height: number;
}

/** Build-only TTF/OTF to BMFont-MSDF adapter. Dependencies are loaded only for this path. */
export async function generateTTFFont(
	name: string,
	fontBytes: Uint8Array,
	characters: string,
	maxSize: number,
	pxRange: number,
	textureFile: string,
	glyphSize = 64,
): Promise<GeneratedTTFFont> {

	const rootPackage = '@playcanvas/font-tools';
	const imagePackage = '@playcanvas/font-tools/image-backend-node';
	const glyphPackage = '@playcanvas/font-tools/glyph-source-msdfgen';
	const kerningPackage = '@playcanvas/font-tools/kerning-fontkit';
	const [ fontTools, imageTools, glyphTools, kerningTools ] = await Promise.all( [
		import( /* @vite-ignore */ rootPackage ),
		import( /* @vite-ignore */ imagePackage ),
		import( /* @vite-ignore */ glyphPackage ),
		import( /* @vite-ignore */ kerningPackage ),
	] );
	const glyphSource = await glyphTools.createMsdfgenGlyphSource( fontBytes );
	let generated: { data: PlayCanvasFontData; textures: Uint8Array[] };
	try {

		generated = await fontTools.generateFont( {
			chars: characters,
			fontName: name,
			size: glyphSize,
			pxrange: pxRange,
			glyphSource,
			imageBackend: imageTools.createNodeImageBackend(),
			kerningSource: kerningTools.fontkitKerningSource( fontBytes ),
		} ) as { data: PlayCanvasFontData; textures: Uint8Array[] };

	} finally {

		glyphSource.dispose?.();

	}

	const entries = Object.values( generated.data.chars );
	const available = new Set( entries.map( entry => entry.letter ) );
	const missing = [ ...characters ].filter( character => !available.has( character ) && !/\s/.test( character ) );
	if ( missing.length ) throw new Error( `TTF font "${ name }" does not contain: ${ [ ...new Set( missing ) ].join( ' ' ) }` );
	const drawable = entries.filter( entry => !/\s/.test( entry.letter ) && entry.width > 0 && entry.height > 0 );
	const pages = packAtlasPages( drawable.map( entry => ( {
		file: `${ entry.id }`,
		width: entry.width,
		height: entry.height,
	} ) ), maxSize, 1 );
	if ( pages.length !== 1 ) throw new Error( `TTF subset "${ name }" needs ${ pages.length } atlas pages; raise maxSize` );
	const page = pages[ 0 ];
	if ( !page ) throw new Error( `TTF subset "${ name }" contains no drawable glyphs` );
	const width = Math.max( 1, page.usedWidth );
	const height = Math.max( 1, page.usedHeight );
	const byId = new Map( entries.map( entry => [ `${ entry.id }`, entry ] ) );
	const sourcePages = generated.textures.map( texture => Buffer.from( texture ) );
	const sharp = await loadSharp();
	const composites = await Promise.all( page.placements.map( async placement => {

		const entry = byId.get( placement.file )!;
		// Raw pixels: no PNG encode/decode round trip per glyph.
		const { data, info } = await sharp( sourcePages[ entry.map ]! ).extract( {
			left: entry.x,
			top: entry.y,
			width: entry.width,
			height: entry.height,
		} ).raw().toBuffer( { resolveWithObject: true } );
		return {
			input: data,
			raw: { width: info.width, height: info.height, channels: info.channels },
			left: placement.x,
			top: placement.y,
		};

	} ) );
	await writeFileAtomic( textureFile, await sharp( {
		create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
	} ).composite( composites ).png( { compressionLevel: 9, adaptiveFiltering: true } ).toBuffer() );

	const placements = new Map( page.placements.map( placement => [ placement.file, placement ] ) );
	const topBearing = Math.min( ...drawable.map( entry => entry.yoffset ) );
	const horizontalBearings = drawable.map( entry => entry.xoffset ).sort( ( a, b ) => a - b );
	const horizontalBearing = horizontalBearings[ Math.floor( horizontalBearings.length / 2 ) ] ?? 0;
	// Glyph boxes (width/height) come in atlas pixels, which grow with glyphSize; advances,
	// bearings and kerning come in units that do not (32 to the em at any size). Both are
	// put on one scale: the nominal size grows with glyphSize (32 at the default 64), and
	// the size-independent metrics with it, so text keeps its size and spacing at any glyphSize.
	const nominal = 32 * glyphSize / 64;
	const metric = glyphSize / 64;
	const chars: FontChar[] = entries.map( entry => {

		const placement = placements.get( `${ entry.id }` );
		const whitespace = /\s/.test( entry.letter );
		return {
			id: entry.id,
			char: entry.letter,
			width: whitespace ? 0 : entry.width,
			height: whitespace ? 0 : entry.height,
			x: placement?.x ?? 0,
			y: placement?.y ?? 0,
			// Remove the common bitmap padding while preserving relative optical bearings.
			// The inverted delta compensates narrow glyphs (such as a comma) whose mark is
			// already positioned farther inside the fixed-size generated glyph bitmap.
			xoffset: whitespace ? 0 : ( horizontalBearing - entry.xoffset ) * metric,
			yoffset: whitespace ? 0 : ( entry.yoffset - topBearing ) * metric,
			xadvance: entry.xadvance * metric,
			page: 0,
		};

	} );
	const kernings: FontKerning[] = [];
	for ( const [ first, seconds ] of Object.entries( generated.data.kerning ?? {} ) ) {

		for ( const [ second, amount ] of Object.entries( seconds ) ) kernings.push( { first: Number( first ), second: Number( second ), amount: amount * metric } );

	}
	return {
		width,
		height,
		font: {
			pages: [ path.basename( textureFile ) ],
			info: { face: generated.data.info.face ?? name, size: nominal, charset: chars.map( glyph => glyph.char ).join( '' ) },
			common: { lineHeight: nominal, base: nominal, scaleW: width, scaleH: height, pages: 1 },
			// The atlas's distance range: text reads it (getFontPXRange) unless given fontPXRange.
			distanceField: { fieldType: 'msdf', distanceRange: pxRange },
			chars,
			kernings,
		},
	};

}
