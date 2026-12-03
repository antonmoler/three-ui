import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const peerDependencies = [ '@playcanvas/font-tools', '@playcanvas/msdfgen-wasm', 'fontkit', 'three', 'gsap', 'sharp', 'vite' ];

export default defineConfig( {
	build: {
		outDir: 'dist',
		// Not in watch mode: watch:lib runs tsc --watch into the same folder, and
		// emptying it on (re)build would delete the declarations tsc already wrote.
		emptyOutDir: !process.argv.includes( '--watch' ),
		target: 'es2020',
		minify: false,
		lib: {
			entry: {
				index: resolve( __dirname, 'src/index.ts' ),
				declarative: resolve( __dirname, 'src/declarative/index.ts' ),
				'declarative-msdf': resolve( __dirname, 'src/declarative/msdf/index.ts' ),
				widgets: resolve( __dirname, 'src/widgets/index.ts' ),
				style: resolve( __dirname, 'src/style/index.ts' ),
				'msdf-text': resolve( __dirname, 'src/text/msdf/index.ts' ),
				vite: resolve( __dirname, 'src/vite/index.ts' ),
				testing: resolve( __dirname, 'src/testing/index.ts' ),
			},
			formats: [ 'es' ],
		},
		rollupOptions: {
			external: id => id.startsWith( 'node:' ) || peerDependencies.some( dependency => id === dependency || id.startsWith( `${ dependency }/` ) ),
			output: {
				entryFileNames: '[name].js',
				chunkFileNames: 'chunks/[name]-[hash].js',
			},
		},
	},
} );
