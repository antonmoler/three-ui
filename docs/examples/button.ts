import type { UINode } from '@antonmoler/three-ui/declarative';
import { mountDescriptorDemo } from './runtime.js';

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', opacity: 0, alignItems: 'center', justifyContent: 'center' },
	children: [
		{
			type: 'Button',
			id: 'cta',
			style: {
				width: 260,
				height: 92,
				backgroundColor: '#f69ddc',
				opacity: 1,
				borderRadius: 28,
			},
			shader: {
				type: 'shine',
				name: 'hover-shine',
				color: '#ffffff',
				opacity: 0.8,
				width: 0.16,
				angle: 24,
				speed: 1.4,
				playback: { autoplay: false, duration: 1.2 },
			},
			animation: {
				enter: { from: { opacity: 0, scale: 0.7 }, to: { opacity: 1, scale: 1 }, duration: 0.45, ease: 'back.out(1.8)' },
				hover: { to: { scale: 1.08 }, duration: 0.18, ease: 'power2.out' },
				leave: { to: { scale: 1 }, duration: 0.18, ease: 'power2.out' },
				click: { from: { scale: 1.08 }, to: { scale: 0.9 }, duration: 0.1, yoyo: true, repeat: 1 },
			},
			events: {
				pointerEnter: ({ target }) => {

					target.animate( 'hover' );
					target.playShader( 'hover-shine' );

				},
				pointerLeave: ({ target }) => target.animate( 'leave' ),
				press: ({ target }) => target.animate( 'click' ),
			},
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
