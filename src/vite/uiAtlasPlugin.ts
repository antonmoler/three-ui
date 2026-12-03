import { createHash } from 'node:crypto';
import { existsSync, realpathSync } from 'node:fs';
import { mkdir, readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin, ResolvedConfig, ViteDevServer } from 'vite';

import { asBytes, fileExists, loadSharp, pruneCache, resolvePosix, toPosixPath, touch, writeFileAtomic } from './cache.js';

const VIRTUAL_PREFIX = '\0three-ui-atlas:';
const IMAGE_IMPORT = /(?:from\s*|import\s*)[ '"`]([^'"`]+\.(?:webp|png|jpe?g))[ '"`]/gi;
/** Whole-line `//` comments: a commented-out import must not pack (or require) its image. */
const LINE_COMMENT = /^[ \t]*\/\/.*$/gm;
/** Bump when the atlas file layout or encoding changes. */
const ATLAS_CACHE_VERSION = 'three-ui-atlas-v2';
const ATLAS_CACHE_FILE = /^ui-atlas-[0-9a-f]{16}(?:-\d+\.webp|\.json)(?:\..+\.tmp)?$/;

export interface UIAtlasPluginOptions {
	/** Enables atlas generation and image-import replacement. Defaults to `true`. */
	enabled?: boolean;
	/** Folders containing declarative UI components whose image imports should be packed. */
	include: string[];
	/** Maximum width and height of one atlas page. Defaults to `2048`. */
	maxSize?: number;
	/** Transparent gap around every image. Defaults to `2` pixels. */
	padding?: number;
}

export interface UIAtlasSourceImage {
	file: string;
	width: number;
	height: number;
	/** SHA-256 of the source bytes when collected by the Vite plugin. */
	contentHash?: string;
}

interface CachedSourceInfo {
	size: number;
	mtimeMs: number;
	width: number;
	height: number;
	contentHash: string;
}

export interface UIAtlasRect {
	x: number;
	y: number;
	width: number;
	height: number;
	atlasWidth: number;
	atlasHeight: number;
}

interface Placement extends UIAtlasSourceImage {
	page: number;
	x: number;
	y: number;
	atlasWidth: number;
	atlasHeight: number;
	atlasFile: string;
}

/** `ui-atlas-<key>.json`: the completion marker and placements of one cached atlas. */
interface AtlasManifest {
	pages: { file: string; width: number; height: number }[];
	/** `atlasFile` is the page's file name inside the cache folder. */
	placements: Placement[];
}

interface Rect {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface UIAtlasPage {
	placements: Omit<Placement, 'atlasWidth' | 'atlasHeight' | 'atlasFile'>[];
	free: Rect[];
	usedWidth: number;
	usedHeight: number;
}

/** Stable manifest of atlas membership and dimensions; code-only edits keep the same value. */
export function atlasSourceSignature(sources: UIAtlasSourceImage[]): string {

	return sources.map( source => `${ source.file }\0${ source.width }x${ source.height }\0${ source.contentHash ?? '' }` ).join( '\n' );

}

async function walk(directory: string): Promise<string[]> {

	const files: string[] = [];
	for ( const entry of await readdir( directory, { withFileTypes: true } ) ) {

		const file = toPosixPath( path.join( directory, entry.name ) );
		if ( entry.isDirectory() ) files.push( ...await walk( file ) );
		else if ( /\.[cm]?[jt]sx?$/.test( entry.name ) ) files.push( file );

	}
	return files;

}

function inside(file: string, roots: string[]): boolean {

	return roots.some( root => file === root || file.startsWith( `${ root }/` ) );

}

/** One `resolve.alias` entry, as vite normalizes them. */
export interface UIAtlasAlias {
	find: string | RegExp;
	replacement: string;
}

/**
 * Resolves an image import the way the project resolves it: relative to the
 * importing file, root-relative (`/src/…`, from `root` like Vite does), as an
 * absolute path, or through the project's aliases (vite's `resolve.alias`), so
 * `@images/logo.webp` packs like `../assets/logo.webp`. Returns a forward-slash
 * path (Vite's id form on every platform), or null for anything else (bare
 * package imports).
 */
export function resolveImageRequest(request: string, importer: string, aliases: readonly UIAtlasAlias[], root?: string): string | null {

	const clean = request.split( '?' )[ 0 ]!;
	if ( /^\.{1,2}\//.test( clean ) ) return resolvePosix( path.dirname( importer ), clean );
	if ( root !== undefined && clean.startsWith( '/' ) ) {

		const posixRoot = resolvePosix( root );
		if ( !clean.startsWith( `${ posixRoot }/` ) ) {

			const fromRoot = resolvePosix( posixRoot, `.${ clean }` );
			if ( existsSync( fromRoot ) ) return fromRoot;

		}

	}
	if ( path.isAbsolute( clean ) ) return resolvePosix( clean );
	for ( const { find, replacement } of aliases ) {

		const replaced = typeof find === 'string'
			? ( clean === find || clean.startsWith( `${ find }/` ) ? replacement + clean.slice( find.length ) : null )
			: ( find.test( clean ) ? clean.replace( find, replacement ) : null );
		if ( replaced !== null ) return path.isAbsolute( replaced ) ? resolvePosix( replaced ) : null;

	}
	return null;

}

async function collectSources(
	roots: string[],
	cache: Map<string, CachedSourceInfo>,
	aliases: readonly UIAtlasAlias[],
	projectRoot: string,
	warn: (message: string) => void,
): Promise<UIAtlasSourceImage[]> {

	const imageFiles = new Set<string>();
	for ( const root of roots ) for ( const componentFile of await walk( root ) ) {

		const source = ( await readFile( componentFile, 'utf8' ) ).replace( LINE_COMMENT, '' );
		for ( const match of source.matchAll( IMAGE_IMPORT ) ) {

			const file = resolveImageRequest( match[ 1 ]!, componentFile, aliases, projectRoot );
			if ( file ) imageFiles.add( file );

		}

	}

	const sharp = await loadSharp();
	const sources: UIAtlasSourceImage[] = [];
	for ( const file of imageFiles ) {

		let fileStat;
		try {

			fileStat = await stat( file );

		} catch ( error ) {

			// Not packed; Vite reports the import itself if it is real.
			if ( ( error as NodeJS.ErrnoException ).code !== 'ENOENT' ) throw error;
			warn( `[three-ui-atlas] image not found, not packed: ${ file }` );
			continue;

		}
		let info = cache.get( file );
		if ( !info || info.size !== fileStat.size || info.mtimeMs !== fileStat.mtimeMs ) {

			const bytes = await readFile( file );
			const metadata = await sharp( bytes ).metadata();
			if ( !metadata.width || !metadata.height ) throw new Error( `Cannot read UI image dimensions: ${ file }` );
			info = {
				size: fileStat.size,
				mtimeMs: fileStat.mtimeMs,
				width: metadata.width,
				height: metadata.height,
				contentHash: createHash( 'sha256' ).update( asBytes( bytes ) ).digest( 'hex' ),
			};
			cache.set( file, info );

		}
		sources.push( { file, width: info.width, height: info.height, contentHash: info.contentHash } );

	}
	return sources.sort( (a, b) => b.width * b.height - a.width * a.height || Math.max( b.width, b.height ) - Math.max( a.width, a.height ) || a.file.localeCompare( b.file ) );

}

function intersects(a: Rect, b: Rect): boolean {

	return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

}

function contains(outer: Rect, inner: Rect): boolean {

	return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;

}

function splitFreeRectangles(free: Rect[], used: Rect): Rect[] {

	const split: Rect[] = [];
	for ( const rect of free ) {

		if ( !intersects( rect, used ) ) {

			split.push( rect );
			continue;

		}
		if ( used.x > rect.x ) split.push( { x: rect.x, y: rect.y, width: used.x - rect.x, height: rect.height } );
		if ( used.x + used.width < rect.x + rect.width ) split.push( {
			x: used.x + used.width,
			y: rect.y,
			width: rect.x + rect.width - used.x - used.width,
			height: rect.height,
		} );
		if ( used.y > rect.y ) split.push( { x: rect.x, y: rect.y, width: rect.width, height: used.y - rect.y } );
		if ( used.y + used.height < rect.y + rect.height ) split.push( {
			x: rect.x,
			y: used.y + used.height,
			width: rect.width,
			height: rect.y + rect.height - used.y - used.height,
		} );

	}

	return split.filter( (rect, index, all) => rect.width > 0 && rect.height > 0 && !all.some( (other, otherIndex) => otherIndex !== index && contains( other, rect ) ) );

}

interface Candidate {
	pageIndex: number;
	freeIndex: number;
	projectedArea: number;
	areaWaste: number;
	shortSideWaste: number;
}

/** Packs rectangles in both axes and reuses free gaps between larger images. */
export function packAtlasPages(sources: UIAtlasSourceImage[], maxSize: number, padding: number): UIAtlasPage[] {

	const pages: UIAtlasPage[] = [];
	for ( const source of sources ) {

		if ( source.width + padding * 2 > maxSize || source.height + padding * 2 > maxSize ) {

			throw new Error( `UI image exceeds the ${ maxSize }x${ maxSize } atlas limit: ${ source.file } (${ source.width }x${ source.height })` );

		}

		const packedWidth = source.width + padding * 2;
		const packedHeight = source.height + padding * 2;
		let best: Candidate | undefined;
		for ( let pageIndex = 0; pageIndex < pages.length; pageIndex++ ) {

			const page = pages[ pageIndex ]!;
			for ( let freeIndex = 0; freeIndex < page.free.length; freeIndex++ ) {

				const rect = page.free[ freeIndex ]!;
				if ( packedWidth > rect.width || packedHeight > rect.height ) continue;
				const projectedWidth = Math.max( page.usedWidth, rect.x + packedWidth );
				const projectedHeight = Math.max( page.usedHeight, rect.y + packedHeight );
				const candidate: Candidate = {
					pageIndex,
					freeIndex,
					projectedArea: projectedWidth * projectedHeight,
					areaWaste: rect.width * rect.height - packedWidth * packedHeight,
					shortSideWaste: Math.min( rect.width - packedWidth, rect.height - packedHeight ),
				};
				if ( !best || candidate.projectedArea < best.projectedArea ||
					( candidate.projectedArea === best.projectedArea && candidate.areaWaste < best.areaWaste ) ||
					( candidate.projectedArea === best.projectedArea && candidate.areaWaste === best.areaWaste && candidate.shortSideWaste < best.shortSideWaste ) ) best = candidate;

			}

		}

		if ( !best ) {

			pages.push( { placements: [], free: [ { x: 0, y: 0, width: maxSize, height: maxSize } ], usedWidth: 0, usedHeight: 0 } );
			best = { pageIndex: pages.length - 1, freeIndex: 0, projectedArea: packedWidth * packedHeight, areaWaste: maxSize * maxSize - packedWidth * packedHeight, shortSideWaste: maxSize - Math.max( packedWidth, packedHeight ) };

		}

		const page = pages[ best.pageIndex ]!;
		const rect = page.free[ best.freeIndex ]!;
		const used = { x: rect.x, y: rect.y, width: packedWidth, height: packedHeight };
		page.placements.push( { ...source, page: best.pageIndex, x: used.x + padding, y: used.y + padding } );
		page.usedWidth = Math.max( page.usedWidth, used.x + used.width );
		page.usedHeight = Math.max( page.usedHeight, used.y + used.height );
		page.free = splitFreeRectangles( page.free, used );

	}
	return pages;

}

/** Converts a top-left image rectangle to an inset, bottom-left WebGL UV rectangle. */
export function atlasUV(placement: UIAtlasRect): readonly [number, number, number, number] {

	const insetX = placement.width > 1 ? 0.5 : 0;
	const insetY = placement.height > 1 ? 0.5 : 0;
	return [
		( placement.x + insetX ) / placement.atlasWidth,
		( placement.atlasHeight - placement.y - placement.height + insetY ) / placement.atlasHeight,
		( placement.width - insetX * 2 ) / placement.atlasWidth,
		( placement.height - insetY * 2 ) / placement.atlasHeight,
	];

}

/** Packs statically imported declarative UI images into GPU atlas pages during Vite builds. */
function uiAtlasPluginImpl(options: UIAtlasPluginOptions): Plugin {

	if ( options.enabled === false ) return { name: 'three-ui-atlas-disabled' };
	const maxSize = options.maxSize ?? 2048;
	const padding = options.padding ?? 2;
	if ( maxSize < 1 || maxSize > 2048 ) throw new Error( 'UI atlas maxSize must be between 1 and 2048' );
	let config: ResolvedConfig;
	/** Include folders as real paths: walked for image imports. */
	let scanRoots: string[] = [];
	/** Include folders as real and as configured paths: matched against importers and watcher events. */
	let roots: string[] = [];
	let outputDirectory = '';
	const placements = new Map<string, Placement>();
	const sourceInfoCache = new Map<string, CachedSourceInfo>();
	let devServer: ViteDevServer | undefined;
	let rebuildQueue: Promise<unknown> = Promise.resolve();
	let reloadTimer: ReturnType<typeof setTimeout> | undefined;
	let scheduledForce = false;
	let currentSourceSignature = '';

	/** Cache key of one atlas build: source manifest plus the packing options. */
	const atlasKey = (signature: string): string => createHash( 'sha256' )
		.update( `${ ATLAS_CACHE_VERSION }\0${ maxSize }\0${ padding }\0` )
		.update( signature )
		.digest( 'hex' )
		.slice( 0, 16 );

	/** Reuses a complete atlas from an earlier run: the manifest (written last) and every page must be intact. */
	const readCachedAtlas = async (manifestFile: string): Promise<Placement[] | null> => {

		if ( !await fileExists( manifestFile ) ) return null;
		try {

			const manifest = JSON.parse( await readFile( manifestFile, 'utf8' ) ) as AtlasManifest;
			if ( !Array.isArray( manifest.pages ) || !Array.isArray( manifest.placements ) ) return null;
			const sharp = await loadSharp();
			for ( const page of manifest.pages ) {

				const metadata = await sharp( path.join( outputDirectory, page.file ) ).metadata();
				if ( metadata.width !== page.width || metadata.height !== page.height ) return null;

			}
			return manifest.placements.map( item => ( { ...item, atlasFile: toPosixPath( path.join( outputDirectory, item.atlasFile ) ) } ) );

		} catch {

			return null;

		}

	};

	const generateAtlas = async (sources: UIAtlasSourceImage[], key: string): Promise<Placement[]> => {

		const sharp = await loadSharp();
		const pages = packAtlasPages( sources, maxSize, padding );
		const manifest: AtlasManifest = { pages: [], placements: [] };
		for ( let pageIndex = 0; pageIndex < pages.length; pageIndex++ ) {

			const page = pages[ pageIndex ]!;
			const atlasWidth = Math.max( 1, page.usedWidth );
			const atlasHeight = Math.max( 1, page.usedHeight );
			const atlasName = `ui-atlas-${ key }-${ pageIndex }.webp`;
			const composites = await Promise.all( page.placements.map( async item => {

				if ( padding <= 0 ) return { input: item.file, left: item.x, top: item.y };
				// Duplicate the outer pixels into the packed padding. Linear filtering
				// can then blend only with the same sprite, never a transparent gap or
				// a neighbouring atlas entry. Raw pixels skip a PNG encode/decode per image.
				const { data, info } = await sharp( item.file ).extend( {
					top: padding,
					bottom: padding,
					left: padding,
					right: padding,
					extendWith: 'copy',
				} ).raw().toBuffer( { resolveWithObject: true } );
				return {
					input: data,
					raw: { width: info.width, height: info.height, channels: info.channels },
					left: item.x - padding,
					top: item.y - padding,
				};

			} ) );
			await writeFileAtomic( path.join( outputDirectory, atlasName ), await sharp( {
				create: { width: atlasWidth, height: atlasHeight, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
			} ).composite( composites ).webp( {
				quality: 90,
				alphaQuality: 100,
				effort: 4,
			} ).toBuffer() );
			manifest.pages.push( { file: atlasName, width: atlasWidth, height: atlasHeight } );
			for ( const item of page.placements ) manifest.placements.push( { ...item, atlasWidth, atlasHeight, atlasFile: atlasName } );

		}
		// Written last: its presence means every page above is complete.
		await writeFileAtomic( path.join( outputDirectory, `ui-atlas-${ key }.json` ), JSON.stringify( manifest ) );
		return manifest.placements.map( item => ( { ...item, atlasFile: toPosixPath( path.join( outputDirectory, item.atlasFile ) ) } ) );

	};

	const rebuild = async (force = false): Promise<boolean> => {

		const sources = await collectSources( scanRoots, sourceInfoCache, config.resolve.alias, config.root, message => config.logger.warn( message ) );
		const nextSourceSignature = atlasSourceSignature( sources );
		if ( !force && nextSourceSignature === currentSourceSignature ) return false;
		await mkdir( outputDirectory, { recursive: true } );
		const key = atlasKey( nextSourceSignature );
		const manifestFile = path.join( outputDirectory, `ui-atlas-${ key }.json` );
		const cached = await readCachedAtlas( manifestFile );
		const next = cached ?? await generateAtlas( sources, key );
		if ( cached ) await touch( [ manifestFile, ...new Set( cached.map( item => item.atlasFile ) ) ] );
		// Content-addressed files are never overwritten with other content, so a
		// parallel build or a running dev server keeps reading valid pages; only
		// entries unused for a while are removed.
		await pruneCache( outputDirectory, name => ATLAS_CACHE_FILE.test( name ), name => name.startsWith( `ui-atlas-${ key }` ) && !name.endsWith( '.tmp' ) );
		placements.clear();
		for ( const item of next ) placements.set( item.file, item );
		const changed = nextSourceSignature !== currentSourceSignature;
		currentSourceSignature = nextSourceSignature;
		return changed;

	};

	const queueRebuild = (force = false): Promise<boolean> => {

		const next = rebuildQueue.then( () => rebuild( force ) );
		rebuildQueue = next.catch( () => undefined );
		return next;

	};

	const scheduleAtlasCheck = (force: boolean): void => {

		if ( !devServer ) return;
		scheduledForce ||= force;
		if ( reloadTimer ) clearTimeout( reloadTimer );
		reloadTimer = setTimeout( () => {

			const forceRebuild = scheduledForce;
			scheduledForce = false;
			void queueRebuild( forceRebuild ).then( changed => {

				if ( !changed ) return;
				devServer!.moduleGraph.invalidateAll();
				devServer!.ws.send( { type: 'full-reload' } );

			} ).catch( error => devServer!.config.logger.error( `[three-ui-atlas] ${ String( error ) }` ) );

		}, 40 );

	};

	return {
		name: 'three-ui-atlas',
		enforce: 'pre',
		configResolved(resolved) {

			config = resolved;
			// Module ids are real paths (symlinks resolved, e.g. macOS /var → /private/var),
			// the configured root may not be: match both, or the atlas silently does nothing.
			scanRoots = options.include.map( root => {

				const resolved = resolvePosix( config.root, root );
				try { return toPosixPath( realpathSync.native( resolved ) ); }
				catch { return resolved; }

			} );
			roots = [ ...new Set( [ ...scanRoots, ...options.include.map( root => resolvePosix( config.root, root ) ) ] ) ];
			// Pages are content-addressed and written atomically, so dev, builds and
			// parallel builds share this folder without overwriting one another.
			outputDirectory = path.join( config.cacheDir, 'three-ui-atlas' );

		},
		configureServer(server) {

			devServer = server;
			const changed = (file: string): void => {

				const resolved = resolvePosix( file );
				if ( placements.has( resolved ) ) {

					sourceInfoCache.delete( resolved );
					scheduleAtlasCheck( false );

				}
				else if ( inside( resolved, roots ) ) scheduleAtlasCheck( false );

			};
			server.watcher.on( 'add', changed );
			server.watcher.on( 'change', changed );
			server.watcher.on( 'unlink', changed );

		},
		async buildStart() {

			await queueRebuild( true );
			for ( const root of roots ) this.addWatchFile( root );
			for ( const file of placements.keys() ) this.addWatchFile( file );

		},
		async resolveId(source, importer) {

			// `?url`, `?inline`, `?raw`…: the importer asked Vite for something else than a sprite.
			if ( source.includes( '?' ) ) return null;
			if ( !importer || importer.startsWith( VIRTUAL_PREFIX ) ) return null;
			const importerFile = toPosixPath( importer.split( '?' )[ 0 ]! );
			if ( !inside( importerFile, roots ) ) return null;
			// Aliases are applied before this plugin runs, so an aliased import
			// arrives here as an absolute path.
			const file = resolveImageRequest( source, importerFile, config.resolve.alias, config.root );
			if ( !file ) return null;
			if ( !placements.has( file ) && /\.(?:webp|png|jpe?g)$/i.test( file ) ) {

				const changed = await queueRebuild();
				// The rebuilt page can move existing UVs, so refresh already-loaded virtual modules once.
				if ( changed && devServer ) setTimeout( () => {

					devServer!.moduleGraph.invalidateAll();
					devServer!.ws.send( { type: 'full-reload' } );

				}, 0 );

			}
			return placements.has( file ) ? `${ VIRTUAL_PREFIX }${ file }` : null;

		},
		load(id) {

			if ( !id.startsWith( VIRTUAL_PREFIX ) ) return null;
			const file = id.slice( VIRTUAL_PREFIX.length );
			const placement = placements.get( file );
			if ( !placement ) throw new Error( `UI atlas entry was not generated: ${ file }` );
			const uv = atlasUV( placement );
			return `import src from ${ JSON.stringify( `${ toPosixPath( placement.atlasFile ) }?url` ) };\nexport default { src, width: ${ placement.width }, height: ${ placement.height }, uv: ${ JSON.stringify( uv ) } };`;

		},
	};

}

/**
 * Public entry point, typed loosely instead of `Plugin`: a consumer of this
 * package almost always has its own separate `vite` install (a different
 * physical package than this one's, even at the same version), and
 * `Plugin`'s `EnvironmentPluginContainer` has a private field, so TS treats
 * the two as nominally incompatible with no way to prove otherwise short of
 * merging the two `node_modules` trees. The real implementation above stays
 * fully typed against this package's own `vite`; only the public surface
 * is widened so consumers don't need to cast.
 */
export function uiAtlasPlugin(options: UIAtlasPluginOptions): any {
	return uiAtlasPluginImpl(options);
}
