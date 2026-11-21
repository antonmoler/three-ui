import type { UINode } from '../../src/declarative/index.js';
import cryingImage from '../../../../src/assets/images/compress/child_crying.webp';
import smokeFoundImage from '../../../../src/assets/images/compress/found_smoke.webp';
import skipSchoolImage from '../../../../src/assets/images/compress/wants_skip_school.webp';

const variants = [ 'wants-skip-school', 'crying', 'smoke-found' ] as const;

/** Hidden story card with another independently switchable image set. */
export function StoryCard(): UINode {

	let current = 0;
	return {
		type: 'Button',
		id: 'story-card',
		visible: false,
		image: skipSchoolImage,
		variants: {
			'wants-skip-school': skipSchoolImage,
			crying: cryingImage,
			'smoke-found': smokeFoundImage,
		},
		style: {
			position: 'absolute',
			width: '38%',
			aspectRatio: 1,
			right: '4%',
			bottom: '10%',
		},
		animation: {
			enter: {
				from: { opacity: 0, scale: 0.72, x: '55%' },
				to: { opacity: 1, scale: 1, x: 0 },
				duration: 0.42,
				ease: 'back.out(1.4)',
			},
			exit: {
				to: { opacity: 0, scale: 0.82, y: '-25%' },
				duration: 0.28,
				ease: 'power2.in',
			},
			press: {
				from: { scale: 1 },
				to: { scale: 0.94 },
				duration: 0.08,
			},
			release: {
				from: { scale: 0.94 },
				to: { scale: 1 },
				duration: 0.08,
				ease: 'power2.out',
			},
		},
		events: {
			press: ({ target }) => {

				current = ( current + 1 ) % variants.length;
				target.setVariant( variants[ current ]! );

			},
		},
	};

}
