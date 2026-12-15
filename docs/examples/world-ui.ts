import { Color, WebGLRenderer } from 'three';
import { Block, update } from '@antonmoler/three-ui';
import { Text } from '@antonmoler/three-ui/text/msdf';
import { createDemoThreeScene } from './shared/threeScene.js';
import { createManagedAnimationLoop } from './shared/managedAnimationLoop.js';

const fontFamily = new URL( '../../examples/fonts/Roboto-msdf.json', import.meta.url ).href;
const fontTexture = new URL( '../../examples/fonts/Roboto-msdf.png', import.meta.url ).href;

function createCard(title: string, copy: string, accent: Color): Block {

	const card = new Block( {
		width: 2.35,
		height: 1.05,
		padding: 0.13,
		contentDirection: 'column',
		justifyContent: 'center',
		alignItems: 'start',
		backgroundColor: new Color( 0x24232e ),
		backgroundOpacity: 0.96,
		borderRadius: 0.12,
		fontFamily,
		fontTexture,
	} );
	const titleRow = new Block( {
		width: 2.05,
		height: 0.28,
		justifyContent: 'start',
		alignItems: 'center',
		backgroundOpacity: 0,
	} );
	const copyRow = new Block( {
		width: 2.05,
		height: 0.34,
		justifyContent: 'start',
		alignItems: 'center',
		backgroundOpacity: 0,
		margin: 0.04,
	} );
	titleRow.add( new Text( { content: title, fontSize: 0.2, fontColor: accent } ) );
	copyRow.add( new Text( { content: copy, fontSize: 0.095, fontColor: new Color( 0xd7d4df ) } ) );
	card.add( titleRow, copyRow );
	return card;

}

/** World-space @antonmoler/three-ui example: the panels are real objects in the perspective scene. */
export async function mountDemo(container: HTMLElement): Promise<() => void> {

	const renderer = new WebGLRenderer( { antialias: true } );
	renderer.autoClear = false;
	renderer.setPixelRatio( Math.min( window.devicePixelRatio, 2 ) );
	container.append( renderer.domElement );
	const world = createDemoThreeScene( renderer );

	const leftCard = createCard( 'WORLD UI', 'Real meshes inside the Three.js scene', new Color( 0xf69ddc ) );
	leftCard.position.set( -2.35, 1.45, 0.15 );
	leftCard.rotation.y = 0.32;

	const rightCard = createCard( 'ORBIT CAMERA', 'Drag to rotate. Scroll to zoom.', new Color( 0xa987ff ) );
	rightCard.position.set( 2.35, 0.95, -0.15 );
	rightCard.rotation.y = -0.32;

	const badge = new Block( {
		width: 0.88,
		height: 0.3,
		padding: 0.05,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: new Color( 0xf69ddc ),
		backgroundOpacity: 1,
		borderRadius: 0.15,
		fontFamily,
		fontTexture,
	} );
	badge.add( new Text( { content: 'LIVE', fontSize: 0.15, fontColor: new Color( 0x1b1b1f ) } ) );
	badge.position.set( 0, 3.15, 0 );

	world.scene.add( leftCard, rightCard, badge );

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
			resizeCommit = setTimeout( commitRendererSize, 120 );

		}

	};
	const scheduleResize = (): void => {

		if ( resizeFrame === undefined ) resizeFrame = requestAnimationFrame( applyResize );

	};
	applyResize();
	const observer = new ResizeObserver( scheduleResize );
	observer.observe( container );

	const renderFrame = (time: number): void => {

		update();
		renderer.clear();
		world.render( time );

	};
	renderCurrentFrame = () => renderFrame( performance.now() );
	const stopAnimationLoop = createManagedAnimationLoop( renderer, renderFrame );

	return () => {

		observer.disconnect();
		if ( resizeFrame !== undefined ) cancelAnimationFrame( resizeFrame );
		if ( resizeCommit !== undefined ) clearTimeout( resizeCommit );
		stopAnimationLoop();
		world.scene.remove( leftCard, rightCard, badge );
		leftCard.clear();
		rightCard.clear();
		badge.clear();
		world.dispose();
		renderer.dispose();
		renderer.forceContextLoss();
		renderer.domElement.remove();

	};

}
