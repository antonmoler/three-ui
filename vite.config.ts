import { defineConfig } from 'vite';
import { msdfFontPlugin, uiAtlasPlugin } from './src/vite/index.js';

export default defineConfig( {
	plugins: [
		msdfFontPlugin( {
			fonts: {
				hud: {
					source: 'examples/fonts/Roboto.ttf',
					characters: '0123456789%$',
				},
			},
		} ),
		uiAtlasPlugin( {
			enabled: true,
			include: [ 'examples/components' ],
			maxSize: 2048,
		} ),
	],
	server: {
		host: true,
		port: 47900,
	},
	preview: {
		host: true,
		port: 47901,
	},
	build: {
		outDir: 'dist-demo',
		emptyOutDir: true,
		target: 'es2020',
	},
} );
