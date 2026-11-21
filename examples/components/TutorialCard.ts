import type { UINode } from '../../src/declarative/index.js';
import cryingImage from '../../../../src/assets/images/compress/child_cry.webp';
import skipSchoolImage from '../../../../src/assets/images/compress/skip_school.webp';
import smokingImage from '../../../../src/assets/images/compress/child_smoke.webp';

const variants = [ 'skip-school', 'crying', 'smoking' ] as const;

/** Hidden tutorial card whose click cycles through three large WebP states. */
export function TutorialCard(): UINode {

	let current = 0;
	return {
		type: 'Button',
		id: 'tutorial-card',
		visible: false,
		image: skipSchoolImage,
		variants: {
			'skip-school': skipSchoolImage,
			crying: cryingImage,
			smoking: smokingImage,
		},
		style: {
			position: 'absolute',
			width: '42%',
			aspectRatio: 1,
			left: '4%',
			top: '18%',
		},
		animation: {
			enter: {
				from: { opacity: 0, scale: 0.72, x: '-55%' },
				to: { opacity: 1, scale: 1, x: 0 },
				duration: 0.42,
				ease: 'back.out(1.4)',
			},
			exit: {
				to: { opacity: 0, scale: 1.08, x: '30%' },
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
