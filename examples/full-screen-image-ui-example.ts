import gsap from 'gsap';
import { TextureLoader } from 'three';

import { update } from '../src/index.js';
import {
	FullScreenImageUI,
	loadFullScreenImageAssets,
	type FullScreenImageUrls,
	type Viewport,
} from './full-screen-image-ui.js';
import { createThreeSphereScene, type ThreeSphereScene } from './threejs.js';

export interface FullScreenImageExampleOptions {
	/** Existing canvas used by the game/application. */
	canvas: HTMLCanvasElement;
	/** Five image URLs; the intended production format is WebP. */
	assets: FullScreenImageUrls;
	/** Called after the sound icon changes. */
	onMuteChange?: (muted: boolean) => void;
	/** Called when the CTA button on the plaque is pressed. */
	onCTA?: () => void;
}

export interface FullScreenImageExample {
	readonly three: ThreeSphereScene;
	readonly ui: FullScreenImageUI;
	showPlaque(): void;
	hidePlaque(): void;
	dispose(): void;
}

/**
 * Mount a complete image-only Three.js UI on an existing canvas.
 *
 * @example
 * ```ts
 * const example = await createFullScreenImageExample({
 *   canvas: document.querySelector('#ui')!,
 *   assets: {
 *     logo: '/ui/logo.webp',
 *     muteOn: '/ui/sound-on.webp',
 *     muteOff: '/ui/sound-off.webp',
 *     plaque: '/ui/plaque.webp',
 *     button: '/ui/continue.webp',
 *   },
 *   onMuteChange: muted => audio.setMuted(muted),
 *   onCTA: () => console.log('CTA pressed'),
 * });
 * example.showPlaque();
 * ```
 */
export async function createFullScreenImageExample(options: FullScreenImageExampleOptions): Promise<FullScreenImageExample> {

	const three = createThreeSphereScene( options.canvas );
	let viewport: Viewport = three.viewport;
	const textures = await loadFullScreenImageAssets( new TextureLoader(), options.assets );
	const ui = new FullScreenImageUI( three.uiScene, textures, viewport );

	const resize = (): void => {

		viewport = three.resize();
		ui.layout( viewport );

	};

	const pointerDown = (event: PointerEvent): void => {

		const rect = options.canvas.getBoundingClientRect();
		const x = event.clientX - rect.left - rect.width / 2;
		const y = -( event.clientY - rect.top - rect.height / 2 );

		if ( ui.hitMute( x, y ) ) {

			options.onMuteChange?.( ui.toggleMuted() );
			return;

		}
		if ( ui.hitButton( x, y ) ) options.onCTA?.();

	};

	window.addEventListener( 'resize', resize );
	options.canvas.addEventListener( 'pointerdown', pointerDown );
	let previousTime = performance.now();
	three.renderer.setAnimationLoop( time => {

		const dt = Math.min( ( time - previousTime ) / 1000, 0.1 );
		previousTime = time;
		update();
		three.render( time, dt );

	} );

	return {
		three,
		ui,
		showPlaque: () => ui.showPanel(),
		hidePlaque: () => ui.hidePanel(),
		dispose: () => {

			window.removeEventListener( 'resize', resize );
			options.canvas.removeEventListener( 'pointerdown', pointerDown );
			three.renderer.setAnimationLoop( null );
			gsap.killTweensOf( ui.panel.position );
			three.uiScene.remove( ui.root );
			for ( const asset of Object.values( textures ) ) asset.texture.dispose();
			three.dispose();

		},
	};

}
