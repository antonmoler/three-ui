import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import type { Plugin, ResolvedConfig, ViteDevServer } from 'vite';

const VIRTUAL_PREFIX = '\0three-ui-atlas:';
const IMAGE_IMPORT = /(?:from\s*|import\s*)[ '"`]([^'"`]+\.(?:webp|png|jpe?g))[ '"`]/gi;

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

		const file = path.join( directory, entry.name );
		if ( entry.isDirectory() ) files.push( ...await walk( file ) );
		else if ( /\.[cm]?[jt]sx?$/.test( entry.name ) ) files.push( file );

	}
	return files;

}

function inside(file: string, roots: string[]): boolean {

	return roots.some( root => file === root || file.startsWith( `${ root }${ path.sep }` ) );

}

/** One `resolve.alias` entry, as vite normalizes them. */
export interface UIAtlasAlias {
	find: string | RegExp;
	replacement: string;
}

/**
 * Resolves an image import the way the project resolves it: relative to the
 * importing file, as an absolute path, or through the project's aliases (vite's
 * `resolve.alias`), so `@images/logo.webp` packs like `../assets/logo.webp`.
 * Returns null for anything else (bare package imports).
 */
export function resolveImageRequest(request: string, importer: string, aliases: readonly UIAtlasAlias[]): string | null {

	const clean = request.split( '?' )[ 0 ]!;
	if ( /^\.{1,2}\//.test( clean ) ) return path.resolve( path.dirname( importer ), clean );
	if ( path.isAbsolute( clean ) ) return path.resolve( clean );
	for ( const { find, replacement } of aliases ) {

		const replaced = typeof find === 'string'
			? ( clean === find || clean.startsWith( `${ find }/` ) ? replacement + clean.slice( find.length ) : null )
			: ( find.test( clean ) ? clean.replace( find, replacement ) : null );
		if ( replaced !== null ) return path.isAbsolute( replaced ) ? path.resolve( replaced ) : null;

	}
	return null;

}

async function collectSources(roots: string[], cache: Map<string, CachedSourceInfo>, aliases: readonly UIAtlasAlias[]): Promise<UIAtlasSourceImage[]> {

	const imageFiles = new Set<string>();
	for ( const root of roots ) for ( const componentFile of await walk( root ) ) {

		const source = await readFile( componentFile, 'utf8' );
		for ( const match of source.matchAll( IMAGE_IMPORT ) ) {

			const file = resolveImageRequest( match[ 1 ]!, componentFile, aliases );
			if ( file ) imageFiles.add( file );

		}

	}

	const sources: UIAtlasSourceImage[] = [];
	for ( const file of imageFiles ) {

		const fileStat = await stat( file );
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
				contentHash: createHash( 'sha256' ).update( bytes.toString( 'base64' ) ).digest( 'hex' ),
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
	let roots: string[] = [];
	let outputDirectory = '';
	const placements = new Map<string, Placement>();
	const sourceInfoCache = new Map<string, CachedSourceInfo>();
	let devServer: ViteDevServer | undefined;
	let rebuildQueue: Promise<unknown> = Promise.resolve();
	let reloadTimer: ReturnType<typeof setTimeout> | undefined;
	let scheduledForce = false;
	let currentSourceSignature = '';

	const rebuild = async (force = false): Promise<boolean> => {

		const sources = await collectSources( roots, sourceInfoCache, config.resolve.alias );
		const nextSourceSignature = atlasSourceSignature( sources );
		if ( !force && nextSourceSignature === currentSourceSignature ) return false;
		placements.clear();
		await rm( outputDirectory, { recursive: true, force: true } );
		await mkdir( outputDirectory, { recursive: true } );
		const pages = packAtlasPages( sources, maxSize, padding );
		for ( let pageIndex = 0; pageIndex < pages.length; pageIndex++ ) {

			const page = pages[ pageIndex ]!;
			const atlasWidth = Math.max( 1, page.usedWidth );
			const atlasHeight = Math.max( 1, page.usedHeight );
			const atlasFile = path.join( outputDirectory, `ui-atlas-${ pageIndex }.webp` );
			const composites = await Promise.all( page.placements.map( async item => ( {
				// Duplicate the outer pixels into the packed padding. Linear filtering
				// can then blend only with the same sprite, never a transparent gap or
				// a neighbouring atlas entry.
				input: padding > 0 ? await sharp( item.file ).extend( {
					top: padding,
					bottom: padding,
					left: padding,
					right: padding,
					extendWith: 'copy',
				} ).png().toBuffer() : item.file,
				left: item.x - padding,
				top: item.y - padding,
			} ) ) );
			await sharp( {
				create: { width: atlasWidth, height: atlasHeight, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
			} ).composite( composites ).webp( {
				quality: 90,
				alphaQuality: 100,
				effort: 4,
			} ).toFile( atlasFile );

			for ( const item of page.placements ) placements.set( item.file, { ...item, atlasWidth, atlasHeight, atlasFile } );

		}
		currentSourceSignature = nextSourceSignature;
		return true;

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
			roots = options.include.map( root => path.resolve( config.root, root ) );
			// A production build must never overwrite textures used by a running dev server.
			outputDirectory = path.join( config.cacheDir, `three-ui-atlas-${ config.command }` );

		},
		configureServer(server) {

			devServer = server;
			const changed = (file: string): void => {

				const resolved = path.resolve( file );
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

			if ( !importer || importer.startsWith( VIRTUAL_PREFIX ) || !inside( importer.split( '?' )[ 0 ]!, roots ) ) return null;
			// Aliases are applied before this plugin runs, so an aliased import
			// arrives here as an absolute path.
			const file = resolveImageRequest( source, importer.split( '?' )[ 0 ]!, config.resolve.alias );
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
			return `import src from ${ JSON.stringify( `${ placement.atlasFile }?url` ) };\nexport default { src, width: ${ placement.width }, height: ${ placement.height }, uv: ${ JSON.stringify( uv ) } };`;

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
