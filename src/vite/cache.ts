import { randomBytes } from 'node:crypto';
import { readFile, readdir, rename, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import type Sharp from 'sharp';

/** Forward-slash path, the form Vite uses for module ids on every platform. */
export function toPosixPath(file: string): string {

	return file.replace( /\\/g, '/' );

}

/** `path.resolve`, then forward slashes, so it compares equal to Vite's ids on Windows too. */
export function resolvePosix(...parts: string[]): string {

	return toPosixPath( path.resolve( ...parts ) );

}

/**
 * Writes through a unique temporary file and a rename, so a reader (another
 * build sharing the cache folder, or the next run after a Ctrl-C) sees either
 * the old file, no file, or the complete new one, never a partial write.
 */
/**
 * `bytes` (a Node Buffer, typically) as a plain Uint8Array over the same memory,
 * no copy: newer @types/node no longer lets a Buffer stand for a Uint8Array.
 */
type ByteView = { buffer: ArrayBufferLike; byteOffset: number; byteLength: number };

export function asBytes(bytes: ByteView): Uint8Array {
	return new Uint8Array( bytes.buffer, bytes.byteOffset, bytes.byteLength );
}

export async function writeFileAtomic(file: string, data: string | ByteView): Promise<void> {

	const temporary = `${ file }.${ process.pid }-${ randomBytes( 4 ).toString( 'hex' ) }.tmp`;
	try {

		await writeFile( temporary, typeof data === 'string' ? data : asBytes( data ) );
		await rename( temporary, file );

	} catch ( error ) {

		await rm( temporary, { force: true } );
		throw error;

	}

}

export async function fileExists(file: string): Promise<boolean> {

	try { return ( await stat( file ) ).isFile(); }
	catch { return false; }

}

/** Marks cache files as used now, so pruning by age keeps what builds still reuse. */
export async function touch(files: string[]): Promise<void> {

	const now = new Date();
	await Promise.all( files.map( file => utimes( file, now, now ).catch( () => undefined ) ) );

}

/** How long an unused cache entry is kept; a parallel build may still read it meanwhile. */
export const CACHE_TTL_MS = 60 * 60 * 1000;

/**
 * Removes files in `directory` that `matches` selects, that `keep` does not, and
 * that nothing has used for `CACHE_TTL_MS` (leftover temporary files included).
 * Age-based, so a parallel build sharing the folder never loses a file it is using.
 */
export async function pruneCache(directory: string, matches: (name: string) => boolean, keep: (name: string) => boolean): Promise<void> {

	let names: string[];
	try { names = await readdir( directory ); }
	catch { return; }
	const cutoff = Date.now() - CACHE_TTL_MS;
	await Promise.all( names.filter( name => matches( name ) && !keep( name ) ).map( async name => {

		const file = path.join( directory, name );
		try {

			if ( ( await stat( file ) ).mtimeMs < cutoff ) await rm( file, { force: true } );

		} catch { /* already gone */ }

	} ) );

}

type SharpFactory = typeof Sharp;
let sharpModule: Promise<SharpFactory> | undefined;

/** Loads `sharp` on first use, with an actionable message when it is not installed. */
export function loadSharp(): Promise<SharpFactory> {

	sharpModule ??= import( 'sharp' ).then(
		module => ( ( module as { default?: SharpFactory } ).default ?? module ) as SharpFactory,
		error => {

			sharpModule = undefined;
			throw new Error( '@antonmoler/three-ui/vite needs the "sharp" package to build UI atlases and MSDF fonts. Install it in your project: bun add -d sharp', { cause: error } );

		},
	);
	return sharpModule;

}

let fontToolsVersion: string | undefined;

/** Version of the installed `@playcanvas/font-tools`, part of the TTF cache key. */
export async function getFontToolsVersion(): Promise<string> {

	if ( fontToolsVersion !== undefined ) return fontToolsVersion;
	try {

		// Its exports map hides package.json, so walk up from the entry point.
		let directory = path.dirname( createRequire( import.meta.url ).resolve( '@playcanvas/font-tools' ) );
		for ( ;; ) {

			const manifest = path.join( directory, 'package.json' );
			if ( await fileExists( manifest ) ) {

				const json = JSON.parse( await readFile( manifest, 'utf8' ) ) as { name?: string; version?: string };
				if ( json.name === '@playcanvas/font-tools' ) return fontToolsVersion = json.version ?? 'unknown';

			}
			const parent = path.dirname( directory );
			if ( parent === directory ) break;
			directory = parent;

		}

	} catch { /* not installed: only JSON fonts can be built */ }
	return fontToolsVersion = 'unknown';

}
