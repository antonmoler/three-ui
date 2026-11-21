import gsap from 'gsap';

import { ui } from '../ui.js';
import { WebAudioLoopPlayer } from '../web-audio.js';

export async function setupUILogic(audioUrl: string): Promise<void> {

	const audio = new WebAudioLoopPlayer( new AudioContext(), { volume: 0.45, muted: true } );
	await audio.load( audioUrl );
	let storyOpened = false;
	const progress = { horizontal: 0.68, vertical: 0.54 };
	let horizontalPercent = 68;
	let verticalPercent = 54;

	const startAudio = (): void => {

		if ( !audio.isMuted() ) audio.start();

	};

	// Try immediately. Ad webviews that permit autoplay start here without a tap.
	// Regular mobile browsers may suspend Web Audio until their first gesture.
	startAudio();
	if ( audio.context.state !== 'running' ) {

		window.addEventListener( 'pointerdown', startAudio, { once: true, capture: true } );
		window.addEventListener( 'touchstart', startAudio, { once: true, capture: true } );
		window.addEventListener( 'keydown', startAudio, { once: true, capture: true } );

	}

	ui.onPress( 'sound', () => {

		const muted = !audio.isMuted();
		audio.setMuted( muted );
		if ( !muted ) startAudio();

	} );

	ui.onPress( 'download-button', () => {

		ui.animate( 'download-button', 'click', {
			onComplete: () => {

				ui.deactivate( 'download-panel' );
				ui.activate( 'tutorial-card' );
				console.info( 'Play Now pressed' );

			},
		} );

	} );

	ui.onPress( 'tutorial-card', () => {

		if ( !storyOpened ) {

			storyOpened = true;
			ui.activate( 'story-card' );

		}
		console.info( 'Tutorial card pressed; story card opened' );

	} );

	ui.onPress( 'story-card', () => {

		console.info( 'Story card pressed; variant changed' );

	} );

	ui.onPress( 'randomize-progress', () => {

		gsap.killTweensOf( progress );
		const horizontal = Math.random();
		const vertical = Math.random();
		gsap.to( progress, {
			horizontal,
			vertical,
			duration: 0.7,
			ease: 'power2.inOut',
			overwrite: true,
				onUpdate: () => {

				ui.setShaderProgress( 'horizontal-progress', 'fill', progress.horizontal );
				ui.setShaderProgress( 'vertical-progress', 'fill', progress.vertical );
				const nextHorizontalPercent = Math.round( progress.horizontal * 100 );
				const nextVerticalPercent = Math.round( progress.vertical * 100 );
				if ( nextHorizontalPercent !== horizontalPercent ) {

					horizontalPercent = nextHorizontalPercent;
					ui.setText( 'horizontal-progress-text', `${ horizontalPercent }%` );

				}
				if ( nextVerticalPercent !== verticalPercent ) {

					verticalPercent = nextVerticalPercent;
					ui.setText( 'vertical-progress-text', `${ verticalPercent }%` );

				}

			},
		} );
		console.info( `Progress randomized: horizontal=${ horizontal.toFixed( 2 ) }, vertical=${ vertical.toFixed( 2 ) }` );

	} );

}
