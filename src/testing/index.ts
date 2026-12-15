/**
 * Test helpers: text without a real font. Under `bun test` (or any runner without Vite) a
 * `virtual:three-ui-font/<name>` import has nothing to resolve it; `stubVirtualFonts` stands in.
 *
 * ```ts
 * // tests/setup.ts, preloaded (bunfig.toml: [test] preload = ["./tests/setup.ts"])
 * import { mock } from 'bun:test';
 * import { stubVirtualFonts } from '@antonmoler/three-ui/testing';
 * stubVirtualFonts( mock.module, [ 'hud' ] );
 * ```
 */
import { Texture } from 'three';

import type { FontChar, FontJSON } from '../components/core/font-types.js';
import type { UIFontResource } from '../declarative/types.js';

/** Every printable ASCII character. */
const CHARSET = Array.from( { length: 95 }, ( _, index ) => String.fromCharCode( 32 + index ) ).join( '' );

/**
 * A stand-in MSDF font: every printable ASCII glyph, 20 wide and 28 high (capitals 4 below the
 * top of a 40-high line) at size 32, and a blank 512 square atlas that needs no loading.
 */
export function stubMSDFFont(): UIFontResource {

	const chars: FontChar[] = Array.from( CHARSET ).map( ( char, index ) => {

		const space = char === ' ';
		return {
			id: char.charCodeAt( 0 ), char, index,
			x: ( index % 16 ) * 32, y: Math.floor( index / 16 ) * 32,
			width: space ? 0 : 20, height: space ? 0 : 28,
			xoffset: 0, yoffset: 4, xadvance: space ? 10 : 22, page: 0,
		};

	} );
	const family: FontJSON = {
		pages: [ 'stub.png' ],
		info: { face: 'stub', size: 32, charset: CHARSET },
		common: { lineHeight: 40, base: 32, scaleW: 512, scaleH: 512, pages: 1 },
		distanceField: { fieldType: 'msdf', distanceRange: 4 },
		chars,
		kernings: [],
	} as FontJSON;
	const texture = new Texture();
	texture.image = { width: 512, height: 512 };
	// A texture object where a URL would go: used as is, nothing is fetched.
	return { family, texture: texture as unknown as string };

}

/** Replaces a module for the tests after it: `mock.module` from `bun:test`, or the like. */
export type ModuleMocker = (specifier: string, factory: () => unknown) => unknown;

/** Makes `import font from 'virtual:three-ui-font/<name>'` give a stub font, for each name. */
export function stubVirtualFonts(mockModule: ModuleMocker, names: readonly string[]): void {

	for ( const name of names ) {

		const font = stubMSDFFont();
		mockModule( `virtual:three-ui-font/${ name }`, () => ( { default: font } ) );

	}

}
