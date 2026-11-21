import './style.css';

import { Color, Scene } from 'three';
import backgroundAudioUrl from '../../../src/assets/sounds/compress/background.ogg';
import { setupLighting } from './bootstrap/setupLighting.js';
import { setupRenderer } from './bootstrap/setupRenderer.js';
import { setupScene } from './bootstrap/setupScene.js';
import { showInitialUI } from './logic/showInitialUI.js';
import { setupUILogic } from './logic/setupUILogic.js';
import { ui } from './ui.js';

async function runComponentUI(): Promise<void> {

	const scene = new Scene();
	scene.background = new Color( 0x101827 );

	const { camera, renderer, pixelRatio } = setupRenderer( window.innerWidth, window.innerHeight );
	camera.position.set( 0, 0.2, 5 );
	setupLighting( scene );
	const sphere = setupScene( scene );

	await ui.mount( { renderer } );
	await setupUILogic( backgroundAudioUrl );
	showInitialUI();

	const applyResize = (): void => {

		const width = window.innerWidth;
		const height = window.innerHeight;
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		renderer.setPixelRatio( pixelRatio() );
		renderer.setSize( width, height );

	};

	const handleResize = (): void => {

		applyResize();
		requestAnimationFrame( applyResize );
		setTimeout( applyResize, 120 );

	};
	window.addEventListener( 'resize', handleResize );
	window.addEventListener( 'orientationchange', handleResize );

	let lastTime = 0;
	const animate = (time: number): void => {

		requestAnimationFrame( animate );
		const dt = Math.min( ( time - lastTime ) / 1000, 0.05 );
		lastTime = time;
		sphere.rotation.y += dt * 0.55;
		sphere.rotation.x = Math.sin( time * 0.0004 ) * 0.12;

		renderer.clear();
		renderer.render( scene, camera );
		ui.render();
		renderer.info.reset();

	};
	animate( 0 );

}

void runComponentUI();
