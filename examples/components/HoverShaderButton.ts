import type { UINode } from '../../src/declarative/index.js';
import buttonImage from '../../../../src/assets/images/compress/download_now.webp';

/** Fixed demo button: mesh scale uses GSAP, while its shine owns local GLSL time. */
export function HoverShaderButton(): UINode {

	return {
		type: 'Button',
		id: 'hover-shader-button',
		image: buttonImage,
		style: {
			position: 'absolute',
			width: '32%',
			bottom: '4%',
		},
		shader: {
			name: 'hover-shine',
			type: 'shine',
			color: '#ffffff',
			opacity: 0.82,
			width: 0.2,
			angle: 22,
			speed: 2.2,
			playback: {
				autoplay: false,
				loop: false,
				duration: 0.85,
			},
		},
		animation: {
			'hover-in': {
				to: { scale: 1.12 },
				duration: 0.18,
				ease: 'power2.out',
			},
			'hover-out': {
				to: { scale: 1 },
				duration: 0.18,
				ease: 'power2.out',
			},
		},
		events: {
			press: ({ ui }) => {

				ui.activate( 'selection-modal' );

			},
			pointerEnter: ({ target }) => {

				target.animate( 'hover-in' );
				target.playShader( 'hover-shine' );

			},
			pointerLeave: ({ target }) => {

				target.animate( 'hover-out' );
				target.stopShader( 'hover-shine' );

			},
		},
	};

}
