import { WebGLRenderer } from 'three';
import { defineUI, type UINode, type UIRuntime } from '@antonmoler/three-ui/declarative';
import { registerMSDFText } from '@antonmoler/three-ui/declarative/msdf';
import { createDemoThreeScene } from './shared/threeScene.js';
import { createManagedAnimationLoop } from './shared/managedAnimationLoop.js';

registerMSDFText( {
	docs: {
		family: new URL( '../../examples/fonts/Roboto-msdf.json', import.meta.url ).href,
		texture: new URL( '../../examples/fonts/Roboto-msdf.png', import.meta.url ).href,
	},
} );

/**
 * Mounts one documentation descriptor into an isolated preview page. `onMount` gets the runtime
 * (for timelines and the like); what it returns runs on unmount.
 */
export async function mountDescriptorDemo(container: HTMLElement, layout: UINode, onMount?: (ui: UIRuntime) => void | (() => void)): Promise<() => void> {

	const renderer = new WebGLRenderer( { antialias: true, alpha: true } );
	renderer.autoClear = false;
	renderer.setClearColor( 0x000000, 0 );
	renderer.setPixelRatio( Math.min( window.devicePixelRatio, 2 ) );
	container.append( renderer.domElement );
	const world = createDemoThreeScene( renderer );

	let resizeFrame: number | undefined;
	let resizeCommit: ReturnType<typeof setTimeout> | undefined;
	let renderedWidth = 0;
	let renderedHeight = 0;
	let renderCurrentFrame: (() => void) | undefined;
	const commitRendererSize = (): void => {

		resizeCommit = undefined;
		renderer.setSize( renderedWidth, renderedHeight, false );
		renderCurrentFrame?.();

	};
	const applyResize = (): void => {

		resizeFrame = undefined;
		const { width, height } = container.getBoundingClientRect();
		const safeWidth = Math.max( 1, Math.round( width ) );
		const safeHeight = Math.max( 1, Math.round( height ) );
		if ( safeWidth === renderedWidth && safeHeight === renderedHeight ) return;
		const initialSize = renderedWidth === 0 || renderedHeight === 0;
		renderedWidth = safeWidth;
		renderedHeight = safeHeight;
		world.resize( safeWidth, safeHeight );
		if ( initialSize ) commitRendererSize();
		else {

			if ( resizeCommit !== undefined ) clearTimeout( resizeCommit );
			// Changing canvas.width/height clears WebGL. Keep the previous buffer stretched
			// by CSS while resizing, then allocate and redraw once the gesture settles.
			resizeCommit = setTimeout( commitRendererSize, 120 );

		}

	};
	const scheduleResize = (): void => {

		if ( resizeFrame === undefined ) resizeFrame = requestAnimationFrame( applyResize );

	};
	applyResize();
	const observer = new ResizeObserver( scheduleResize );
	observer.observe( container );

	const ui = defineUI( layout );
	await ui.mount( { renderer } );
	ui.root.enter();
	const unmount = onMount?.( ui );
	const renderFrame = (time: number): void => {

		renderer.clear();
		world.render( time );
		ui.render();

	};
	renderCurrentFrame = () => renderFrame( performance.now() );
	const stopAnimationLoop = createManagedAnimationLoop( renderer, renderFrame );

	return () => {

		observer.disconnect();
		if ( resizeFrame !== undefined ) cancelAnimationFrame( resizeFrame );
		if ( resizeCommit !== undefined ) clearTimeout( resizeCommit );
		stopAnimationLoop();
		unmount?.();
		ui.dispose();
		world.dispose();
		renderer.dispose();
		renderer.forceContextLoss();
		renderer.domElement.remove();

	};

}
