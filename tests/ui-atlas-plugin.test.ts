import { describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { atlasSourceSignature, atlasUV, packAtlasPages, resolveImageRequest, type UIAtlasSourceImage } from '../src/vite/uiAtlasPlugin.js';
import { collectStaticTextCharacters, resolveFontCharacters } from '../src/vite/msdfFontPlugin.js';
import { generateTTFFont } from '../src/vite/ttfFontGenerator.js';

describe( 'UI atlas packing', () => {

		test( 'keeps its source manifest stable across code-only changes', () => {

		const sources = [
			{ file: '/ui/a.webp', width: 100, height: 50, contentHash: 'aaa' },
			{ file: '/ui/b.webp', width: 64, height: 64, contentHash: 'bbb' },
		];
		const signature = atlasSourceSignature( sources );

		expect( atlasSourceSignature( sources.map( source => ( { ...source } ) ) ) ).toBe( signature );
		expect( atlasSourceSignature( [ ...sources, { file: '/ui/c.webp', width: 32, height: 32 } ] ) ).not.toBe( signature );
		expect( atlasSourceSignature( [ { ...sources[ 0 ]!, width: 101 }, sources[ 1 ]! ] ) ).not.toBe( signature );
		expect( atlasSourceSignature( [ { ...sources[ 0 ]!, contentHash: 'changed-with-the-same-size' }, sources[ 1 ]! ] ) ).not.toBe( signature );

	} );

	test( 'reuses vertical free space instead of creating another shelf row', () => {

		const sources: UIAtlasSourceImage[] = [
			{ file: 'large', width: 60, height: 60 },
			{ file: 'square', width: 40, height: 40 },
			{ file: 'short', width: 40, height: 20 },
		];
		const [ page ] = packAtlasPages( sources, 100, 0 );

		expect( page ).toBeDefined();
		expect( page!.placements ).toHaveLength( 3 );
		expect( page!.usedWidth ).toBe( 100 );
		expect( page!.usedHeight ).toBe( 60 );
		expect( page!.placements.find( item => item.file === 'short' ) ).toMatchObject( { x: 60, y: 40 } );

	} );

	test( 'never overlaps padded image rectangles', () => {

		const padding = 2;
		const [ page ] = packAtlasPages( [
			{ file: 'a', width: 70, height: 45 },
			{ file: 'b', width: 35, height: 80 },
			{ file: 'c', width: 52, height: 28 },
			{ file: 'd', width: 18, height: 18 },
		], 128, padding );
		const rectangles = page!.placements.map( item => ( {
			x: item.x - padding,
			y: item.y - padding,
			width: item.width + padding * 2,
			height: item.height + padding * 2,
		} ) );

		for ( let i = 0; i < rectangles.length; i++ ) for ( let j = i + 1; j < rectangles.length; j++ ) {

			const a = rectangles[ i ]!;
			const b = rectangles[ j ]!;
			const overlaps = a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
			expect( overlaps ).toBeFalse();

		}

	} );

	test( 'converts top-left packing coordinates to bottom-left WebGL UVs', () => {

		const uv = atlasUV( { x: 10, y: 10, width: 20, height: 20, atlasWidth: 100, atlasHeight: 100 } );
		expect( uv[ 0 ] ).toBeCloseTo( 0.105 );
		expect( uv[ 1 ] ).toBeCloseTo( 0.705 );
		expect( uv[ 2 ] ).toBeCloseTo( 0.19 );
		expect( uv[ 3 ] ).toBeCloseTo( 0.19 );

	} );

	test( 'resolves image imports the way the project does: relative, absolute, or aliased', () => {

		const root = path.resolve( '/project' );
		const importer = path.join( root, 'src/ui/GameUI.ts' );
		const aliases = [
			{ find: '@images', replacement: path.join( root, 'assets' ) },
			{ find: /^~ui\//, replacement: `${ path.join( root, 'ui-art' ) }/` },
			{ find: '@pkg', replacement: 'some-package' },
		];

		expect( resolveImageRequest( '../art/a.webp', importer, aliases ) ).toBe( path.join( root, 'src/art/a.webp' ) );
		expect( resolveImageRequest( path.join( root, 'x/b.png' ), importer, aliases ) ).toBe( path.join( root, 'x/b.png' ) );
		expect( resolveImageRequest( '@images/c.webp?url', importer, aliases ) ).toBe( path.join( root, 'assets/c.webp' ) );
		expect( resolveImageRequest( '~ui/d.png', importer, aliases ) ).toBe( path.join( root, 'ui-art/d.png' ) );
		// Only a whole prefix segment matches, and aliases to packages are not files.
		expect( resolveImageRequest( '@imagesX/e.webp', importer, aliases ) ).toBeNull();
		expect( resolveImageRequest( '@pkg/f.webp', importer, aliases ) ).toBeNull();
		expect( resolveImageRequest( 'some-package/g.webp', importer, aliases ) ).toBeNull();

	} );

} );

describe( 'MSDF font subsetting', () => {

	test( 'collects characters from static text and setText declarations', () => {

		const characters = collectStaticTextCharacters( `
			{ type: 'Text', text: 'Score 42%' }
			ui.setText( 'status', "Ready!" );
			ui.setText( 'runtime', \`\${ value }%\` );
		` );

		for ( const character of 'Score 42%Ready!' ) expect( characters ).toContain( character );
		expect( characters ).not.toContain( '$' );
		expect( characters ).not.toContain( '{' );

	} );

	test( 'treats explicit characters as a strict glyph whitelist', () => {

		expect( resolveFontCharacters( '0123456789%$', 'Score 42% Ready!' ) ).toBe( '$%0123456789' );
		expect( resolveFontCharacters( undefined, 'Score 42%' ) ).toContain( 'S' );

	} );

	test( 'generates a one-page BMFont MSDF subset directly from TTF', async () => {

		const directory = await mkdtemp( path.join( tmpdir(), 'three-ui-ttf-' ) );
		try {

			const bytes = Uint8Array.from( await readFile( new URL( '../examples/fonts/Roboto.ttf', import.meta.url ) ) );
			const result = await generateTTFFont( 'test', bytes, '01%$,', 512, 4, path.join( directory, 'font.png' ) );
			expect( result.font.chars.map( glyph => glyph.char ).sort().join( '' ) ).toBe( '$%,01' );
			expect( result.font.pages ).toEqual( [ 'font.png' ] );
			expect( result.font.common.pages ).toBe( 1 );
			const comma = result.font.chars.find( glyph => glyph.char === ',' )!;
			const zero = result.font.chars.find( glyph => glyph.char === '0' )!;
			expect( comma.yoffset ).toBeGreaterThan( zero.yoffset );
			expect( comma.xoffset ).toBeLessThan( zero.xoffset );
			expect( result.width ).toBeLessThanOrEqual( 512 );
			expect( result.height ).toBeLessThanOrEqual( 512 );

		} finally {

			await rm( directory, { recursive: true, force: true } );

		}

	}, 10_000 );

} );
