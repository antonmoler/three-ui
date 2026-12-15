/**
 * Fails when dist/ is older than src/. Consumers resolve the runtime code from
 * src (the "source" export condition) but Vite loads `@antonmoler/three-ui/vite` for their
 * vite.config without that condition, i.e. from dist: an unbuilt edit in
 * src/vite (or anywhere else, for consumers without "source") silently does not
 * apply there. Run `bun run build:lib` when this fails.
 */
import { stat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve( import.meta.dir, '..' );
const entries = [ 'index', 'declarative', 'declarative-msdf', 'widgets', 'style', 'msdf-text', 'vite', 'testing' ];

let oldestOutput = Infinity;
for ( const entry of entries ) {

	const file = path.join( root, 'dist', `${ entry }.js` );
	try {

		oldestOutput = Math.min( oldestOutput, ( await stat( file ) ).mtimeMs );

	} catch {

		console.error( `dist is incomplete (missing ${ path.relative( root, file ) }); run: bun run build:lib` );
		process.exit( 1 );

	}

}

const stale: string[] = [];
for await ( const file of new Bun.Glob( 'src/**/*.{ts,glsl,vert,frag}' ).scan( { cwd: root } ) ) {

	if ( ( await stat( path.join( root, file ) ) ).mtimeMs > oldestOutput ) stale.push( file );

}

if ( stale.length ) {

	console.error( `dist is older than ${ stale.length } source file(s); run: bun run build:lib\n  ${ stale.slice( 0, 20 ).join( '\n  ' ) }${ stale.length > 20 ? '\n  …' : '' }` );
	process.exit( 1 );

}
console.log( 'dist is up to date with src' );
