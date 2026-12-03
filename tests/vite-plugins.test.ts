import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { build, type Rollup } from 'vite';

import { fontSignature, msdfFontPlugin } from '../src/vite/msdfFontPlugin.js';
import { resolveImageRequest, uiAtlasPlugin } from '../src/vite/uiAtlasPlugin.js';
import { isInsideOut, turnInsideOut } from '../src/vite/ttfFontGenerator.js';

const FONT = new URL( '../examples/fonts/Roboto.ttf', import.meta.url );

let fixture = '';

async function png(file: string, size: number, color: { r: number; g: number; b: number }): Promise<void> {

	await sharp( { create: { width: size, height: size, channels: 4, background: { ...color, alpha: 1 } } } ).png().toFile( file );

}

beforeAll( async () => {

	fixture = await mkdtemp( path.join( tmpdir(), 'three-ui-vite-' ) );
	await mkdir( path.join( fixture, 'img' ) );
	await mkdir( path.join( fixture, 'ui' ) );
	await mkdir( path.join( fixture, 'fonts' ) );
	await copyFile( FONT, path.join( fixture, 'fonts/hud.ttf' ) );
	await png( path.join( fixture, 'img/a.png' ), 8, { r: 255, g: 0, b: 0 } );
	await png( path.join( fixture, 'img/b.png' ), 4, { r: 0, g: 0, b: 255 } );
	await png( path.join( fixture, 'img/c.png' ), 6, { r: 0, g: 255, b: 0 } );
	await writeFile( path.join( fixture, 'ui/Panel.ts' ), [
		`import a from '../img/a.png';`,
		`import b from '../img/b.png';`,
		// Root-relative, the way Vite resolves it (from the project root).
		`import c from '/img/c.png';`,
		// Commented out: neither packed nor a build error although the file does not exist.
		`// import gone from '../img/gone.png';`,
		`export { a, b, c };`,
	].join( '\n' ) );
	// b.png is in the atlas, but this import asks Vite for a plain URL.
	await writeFile( path.join( fixture, 'ui/Link.ts' ), `import bUrl from '../img/b.png?url';\nexport { bUrl };\n` );
	await writeFile( path.join( fixture, 'main.js' ), [
		`import * as panel from './ui/Panel.ts';`,
		`import { bUrl } from './ui/Link.ts';`,
		`import font from 'virtual:three-ui-font/hud';`,
		`console.log( panel, bUrl, font );`,
	].join( '\n' ) );

} );

afterAll( async () => {

	await rm( fixture, { recursive: true, force: true } );

} );

async function buildFixture(cacheDir: string): Promise<Rollup.RollupOutput> {

	const result = await build( {
		root: fixture,
		configFile: false,
		logLevel: 'silent',
		cacheDir,
		plugins: [
			msdfFontPlugin( { report: false, fonts: { hud: { source: 'fonts/hud.ttf', characters: '0123' } } } ),
			uiAtlasPlugin( { include: [ 'ui' ] } ),
		],
		build: {
			write: false,
			minify: false,
			assetsInlineLimit: 0,
			rollupOptions: { input: path.join( fixture, 'main.js' ) },
		},
	} );
	return ( Array.isArray( result ) ? result[ 0 ] : result ) as Rollup.RollupOutput;

}

function assetNames(output: Rollup.RollupOutput): string[] {

	return output.output.filter( item => item.type === 'asset' ).map( item => item.fileName ).sort();

}

async function inodes(directory: string): Promise<Map<string, number>> {

	const result = new Map<string, number>();
	for ( const name of await readdir( directory ) ) result.set( name, ( await stat( path.join( directory, name ) ) ).ino );
	return result;

}

describe( 'Vite plugins on a real build', () => {

	test( 'packs the atlas, leaves ?url imports alone, and reuses the cache on the next run', async () => {

		const cacheDir = path.join( fixture, '.cache-reuse' );
		const first = await buildFixture( cacheDir );
		const names = assetNames( first );
		expect( names.filter( name => /ui-atlas-[0-9a-f]{16}-0-.*\.webp$/.test( name ) ) ).toHaveLength( 1 );
		// The ?url import is a standalone asset, not the atlas sprite object.
		expect( names.some( name => /\/b-[^/]+\.png$/.test( name ) ) ).toBeTrue();
		expect( names.some( name => /\/a-[^/]+\.png$/.test( name ) ) ).toBeFalse();
		expect( names.some( name => /\/c-[^/]+\.png$/.test( name ) ) ).toBeFalse();
		const code = first.output.find( item => item.type === 'chunk' )!.code;
		expect( code ).toContain( 'uv:' );

		const fontDirectory = path.join( cacheDir, 'three-ui-msdf-font' );
		const atlasDirectory = path.join( cacheDir, 'three-ui-atlas' );
		const before = new Map( [ ...await inodes( fontDirectory ), ...await inodes( atlasDirectory ) ] );
		expect( [ ...before.keys() ].filter( name => name.endsWith( '.tmp' ) ) ).toHaveLength( 0 );

		const second = await buildFixture( cacheDir );
		expect( assetNames( second ) ).toEqual( names );
		// A cache hit reads the files; a regeneration would rename new ones into place.
		const after = new Map( [ ...await inodes( fontDirectory ), ...await inodes( atlasDirectory ) ] );
		expect( after ).toEqual( before );

	}, 30_000 );

	test( 'regenerates corrupted cache files instead of trusting them', async () => {

		const cacheDir = path.join( fixture, '.cache-corrupt' );
		await buildFixture( cacheDir );
		const fontDirectory = path.join( cacheDir, 'three-ui-msdf-font' );
		const atlasDirectory = path.join( cacheDir, 'three-ui-atlas' );
		const fontJSON = ( await readdir( fontDirectory ) ).find( name => name.endsWith( '.json' ) )!;
		const fontPNG = ( await readdir( fontDirectory ) ).find( name => name.endsWith( '.png' ) )!;
		const atlasPage = ( await readdir( atlasDirectory ) ).find( name => name.endsWith( '.webp' ) )!;
		// What an interrupted non-atomic write would have left behind.
		await writeFile( path.join( fontDirectory, fontJSON ), '{"chars":[' );
		await writeFile( path.join( fontDirectory, fontPNG ), Buffer.alloc( 0 ) );
		await writeFile( path.join( atlasDirectory, atlasPage ), Buffer.from( 'RIFF' ) );

		await buildFixture( cacheDir );
		expect( JSON.parse( await readFile( path.join( fontDirectory, fontJSON ), 'utf8' ) ).chars.length ).toBeGreaterThan( 0 );
		expect( ( await sharp( path.join( fontDirectory, fontPNG ) ).metadata() ).width ).toBeGreaterThan( 0 );
		expect( ( await sharp( path.join( atlasDirectory, atlasPage ) ).metadata() ).width ).toBeGreaterThan( 0 );

	}, 30_000 );

	test( 'two builds sharing one cacheDir in parallel both succeed with the same output', async () => {

		const cacheDir = path.join( fixture, '.cache-parallel' );
		const [ a, b ] = await Promise.all( [ buildFixture( cacheDir ), buildFixture( cacheDir ) ] );
		expect( assetNames( a ) ).toEqual( assetNames( b ) );
		const leftovers = [ ...await readdir( path.join( cacheDir, 'three-ui-atlas' ) ), ...await readdir( path.join( cacheDir, 'three-ui-msdf-font' ) ) ];
		expect( leftovers.filter( name => name.endsWith( '.tmp' ) ) ).toHaveLength( 0 );

	}, 30_000 );

} );

describe( 'MSDF font plugin queue', () => {

	test( 'recovers after a failed build instead of replaying the error', async () => {

		const root = path.join( fixture, 'queue' );
		await mkdir( root, { recursive: true } );
		const plugin = msdfFontPlugin( { report: false, fonts: { hud: { source: 'late.ttf', characters: '01' } } } );
		const logger = { info() {}, warn() {}, error() {} };
		plugin.configResolved( { root, cacheDir: path.join( root, '.cache' ), command: 'serve', logger } );
		const context = { addWatchFile() {} };

		// The font does not exist yet (or a glyph is missing): the build fails…
		await expect( plugin.buildStart.call( context ) ).rejects.toThrow( /Failed to generate MSDF font "hud"/ );
		// …and once it is fixed, the same plugin instance builds again.
		await copyFile( FONT, path.join( root, 'late.ttf' ) );
		await plugin.buildStart.call( context );
		expect( await plugin.load( '\0three-ui-msdf-font:hud' ) ).toContain( 'import family from' );

	}, 30_000 );

} );

describe( 'MSDF font sources', () => {

	test( 'a pre-built JSON font with no characters and nothing to scan keeps every glyph', async () => {

		const root = path.join( fixture, 'prebuilt' );
		await mkdir( root, { recursive: true } );
		const glyph = ( char: string, x: number ) => ( { id: char.charCodeAt( 0 ), char, x, y: 0, width: 8, height: 8, xoffset: 0, yoffset: 0, xadvance: 9, page: 0 } );
		await writeFile( path.join( root, 'font.json' ), JSON.stringify( {
			pages: [ 'font.png' ], info: { face: 'x', size: 8, charset: 'ABC' }, common: { lineHeight: 10, base: 8, scaleW: 32, scaleH: 8, pages: 1 },
			chars: [ glyph( 'A', 0 ), glyph( 'B', 10 ), glyph( 'C', 20 ) ], kernings: [],
		} ) );
		await png( path.join( root, 'font.png' ), 32, { r: 0, g: 0, b: 0 } );
		const plugin = msdfFontPlugin( { report: false, fonts: { hud: { source: 'font.json', texture: 'font.png' } } } );
		plugin.configResolved( { root, cacheDir: path.join( root, '.cache' ), command: 'serve', logger: { info() {}, warn() {}, error() {} } } );
		await plugin.buildStart.call( { addWatchFile() {} } );
		const fontDirectory = path.join( root, '.cache', 'three-ui-msdf-font' );
		const json = ( await readdir( fontDirectory ) ).find( name => name.endsWith( '.json' ) )!;
		const font = JSON.parse( await readFile( path.join( fontDirectory, json ), 'utf8' ) );
		expect( font.chars.map( ( c: { char: string } ) => c.char ).sort().join( '' ) ).toBe( 'ABC' );

	}, 30_000 );

	test( 'an unknown virtual font names the ones configured', () => {

		const plugin = msdfFontPlugin( { report: false, fonts: { hud: { source: 'fonts/hud.ttf', characters: '0' } } } );
		plugin.configResolved( { root: fixture, cacheDir: path.join( fixture, '.cache' ), command: 'serve', logger: { info() {}, warn() {}, error() {} } } );
		expect( () => plugin.resolveId( 'virtual:three-ui-font/title' ) ).toThrow( /"title" \(configured: "hud"\)/ );

	} );

	test( 'a field that came out inside out is found, and turned over', () => {

		// 2×2 glyphs, RGB: corners read their distance's median.
		const glyph = ( value: number ) => ( { input: Buffer.alloc( 12, value ), raw: { width: 2, height: 2, channels: 3 } } );
		expect( isInsideOut( [ glyph( 0 ), glyph( 10 ) ] ) ).toBeFalse();
		const inverted = [ glyph( 255 ), glyph( 240 ) ];
		expect( isInsideOut( inverted ) ).toBeTrue();
		for ( const g of inverted ) turnInsideOut( g.input, 3 );
		expect( [ ...inverted[ 1 ]!.input ] ).toEqual( Array( 12 ).fill( 15 ) );
		expect( isInsideOut( inverted ) ).toBeFalse();

	} );

} );

describe( 'cache keys and import resolution', () => {

	test( 'font signature parts are delimited, so different options never share a key', () => {

		const bytes = new Uint8Array( [ 1, 2, 3 ] );
		expect( fontSignature( bytes, undefined, 'AB', 51, 24, 64, '0.1.2' ) ).not.toBe( fontSignature( bytes, undefined, 'AB', 512, 4, 64, '0.1.2' ) );
		expect( fontSignature( bytes, undefined, 'AB', 512, 4, 64, '0.1.2' ) ).not.toBe( fontSignature( bytes, undefined, 'AB', 512, 4, 64, '0.1.3' ) );
		expect( fontSignature( bytes, undefined, 'AB', 512, 4, 64, '0.1.2' ) ).toBe( fontSignature( Uint8Array.from( bytes ), undefined, 'AB', 512, 4, 64, '0.1.2' ) );

	} );

	test( 'root-relative imports resolve from the project root when the file is there', () => {

		const importer = path.join( fixture, 'ui/Panel.ts' );
		expect( resolveImageRequest( '/img/c.png', importer, [], fixture ) ).toBe( path.join( fixture, 'img/c.png' ).replace( /\\/g, '/' ) );
		// Not under the root: an absolute file-system path.
		expect( resolveImageRequest( '/nowhere/x.png', importer, [], fixture ) ).toBe( path.resolve( '/nowhere/x.png' ).replace( /\\/g, '/' ) );

	} );

} );
