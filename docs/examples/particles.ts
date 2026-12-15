import { registerParticles, type UINode } from '@antonmoler/three-ui/declarative';
import { mountDescriptorDemo } from './runtime.js';

registerParticles();

const colors = [ '#f69ddc', '#a987ff', '#62d6ff', '#ffcf70', '#7dffa8' ];
let sparkling = false;
/** The confetti burst's stop, while one is pending. */
let burstEnd: ReturnType<typeof setTimeout> | undefined;

const action = (id: string, label: string, onPress: NonNullable<UINode['events']>['press']): UINode => ( {
	type: 'Button', id,
	style: { width: 150, height: 52, backgroundColor: '#f69ddc', opacity: 1, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
	animation: { press: { to: { scale: 0.9 }, duration: 0.07 }, release: { to: { scale: 1 }, duration: 0.1 } },
	events: { press: onPress },
	children: [ { type: 'Text', text: label, style: { fontFamily: 'docs', fontSize: 15, fontWeight: 700, color: '#1b1b1f' } } ],
} );

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', opacity: 0, justifyContent: 'center', alignItems: 'center' },
	children: [
		{
			// Sparkles: rising slowly from the middle, swaying; on while toggled.
			type: 'Particles', id: 'sparkles',
			style: { position: 'absolute', width: '60%', height: '60%', zIndex: 1 },
			particles: {
				capacity: 60, rate: 24, lifetime: [ 1.2, 2.2 ], size: [ 5, 9 ], aspectRatio: 1,
				velocityX: [ -20, 20 ], velocityY: [ 30, 80 ], accelerationY: 0,
				swayAmplitude: [ 6, 18 ], swaySpeed: [ 2, 4 ], colors: [ '#ffffff', '#ffe66b' ], spawn: 'area',
			},
		},
		{
			// Confetti: a burst from the top, falling and tumbling.
			type: 'Particles', id: 'confetti',
			style: { position: 'absolute', width: '100%', height: '100%', zIndex: 2 },
			particles: {
				capacity: 120, rate: 400, lifetime: [ 1.8, 3 ], size: [ 8, 13 ], aspectRatio: [ 1.3, 2 ],
				velocityX: [ -120, 120 ], velocityY: [ -160, 20 ], accelerationY: -260,
				angularVelocity: [ -8, 8 ], swayAmplitude: [ 8, 24 ], swaySpeed: [ 2, 5 ], colors, spawn: 'top',
			},
		},
		{
			type: 'Panel',
			style: { flexDirection: 'row', gap: 14, opacity: 0, zIndex: 3 },
			children: [
				action( 'confetti-burst', 'CONFETTI', ( { ui } ) => {

					// Emits while playing: a quarter of a second of it is a burst.
					ui.playEffect( 'confetti' );
					if ( burstEnd !== undefined ) clearTimeout( burstEnd );
					burstEnd = setTimeout( () => { burstEnd = undefined; ui.stopEffect( 'confetti' ); }, 250 );

				} ),
				action( 'sparkles-toggle', 'SPARKLES', ( { ui } ) => {

					sparkling = !sparkling;
					if ( sparkling ) ui.playEffect( 'sparkles' );
					else ui.stopEffect( 'sparkles' );

				} ),
			],
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout, () => () => {

	if ( burstEnd !== undefined ) clearTimeout( burstEnd );
	burstEnd = undefined;
	sparkling = false;

} );
