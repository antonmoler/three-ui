import type { UINode } from '../../src/declarative/index.js';
import soundOffImage from '../../../../src/assets/images/compress/muted.webp';
import soundOnImage from '../../../../src/assets/images/compress/unmuted.webp';

/** Bottom-right sound button with both WebP states preloaded. */
export function MuteButton(): UINode {
	let muted = true;

	return {
		type: 'Button',
		id: 'sound',
		image: soundOffImage,
		variants: {
			unmuted: soundOnImage,
			muted: soundOffImage,
		},
		style: {
			position: 'absolute',
			right: 20,
			bottom: 20,
			width: 56,
			aspectRatio: 1,
		},
		animation: {
			press: {
				from: { scale: 1 },
				to: { scale: 0.86 },
				duration: 0.08,
			},
			release: {
				from: { scale: 0.86 },
				to: { scale: 1 },
				duration: 0.08,
				ease: 'power2.out',
			},
		},
		events: {
			press: ({ target }) => {

				const previous = muted;
				muted = !muted;
				target.setVariant( muted ? 'muted' : 'unmuted' );
				console.info( `Mute status changed: ${ previous ? 'on' : 'off' } → ${ muted ? 'on' : 'off' }` );

			},
		},
	};

}
