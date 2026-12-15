import type { UIAnimation, UINode } from '@antonmoler/three-ui/declarative';
import { mountDescriptorDemo } from './runtime.js';

const ids = [ 'fade-card', 'scale-card', 'slide-x-card', 'slide-y-card', 'rotate-card', 'delay-card' ];

const animatedCard = (id: string, title: string, enter: UIAnimation, color: string): UINode => ( {
	type: 'Panel', id,
	style: { width: '100%', height: '100%', backgroundColor: color, opacity: 0.92, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
	animation: { enter },
	children: [ {
		type: 'Text', text: title,
		style: { width: '90%', height: 30, fontFamily: 'docs', fontSize: 16, fontWeight: 700, color: '#1b1b1f', textAlign: 'center' },
	} ],
} );

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', padding: 22, opacity: 0, flexDirection: 'column', alignItems: 'center', justifyContent: 'space-around' },
	children: [
		{
			type: 'Panel',
			style: { display: 'grid', gridTemplateColumns: 3, width: '94%', height: '70%', gap: 16, opacity: 0 },
			children: [
				animatedCard( ids[ 0 ]!, 'OPACITY', { from: { opacity: 0 }, to: { opacity: 0.92 }, duration: 0.6 }, '#f69ddc' ),
				animatedCard( ids[ 1 ]!, 'SCALE', { from: { scale: 0 }, to: { scale: 1 }, duration: 0.55, ease: 'back.out(1.7)' }, '#a987ff' ),
				animatedCard( ids[ 2 ]!, 'SLIDE X', { from: { x: '-120%' }, to: { x: 0 }, duration: 0.55, ease: 'power3.out' }, '#62d6ff' ),
				animatedCard( ids[ 3 ]!, 'SLIDE Y', { from: { y: '140%' }, to: { y: 0 }, duration: 0.55, ease: 'power3.out' }, '#ffcf70' ),
				animatedCard( ids[ 4 ]!, 'ROTATION', { from: { rotation: -0.45, scale: 0.7 }, to: { rotation: 0, scale: 1 }, duration: 0.65, ease: 'back.out(1.4)' }, '#ff8e9e' ),
				animatedCard( ids[ 5 ]!, 'DELAY', { from: { opacity: 0, scale: 0.65 }, to: { opacity: 0.92, scale: 1 }, delay: 0.55, duration: 0.5 }, '#8ee6ae' ),
			],
		},
		{
			type: 'Button', id: 'replay-animations',
			style: { width: 190, height: 52, backgroundColor: '#f69ddc', opacity: 1, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
			animation: { press: { to: { scale: 0.9 }, duration: 0.08 }, release: { to: { scale: 1 }, duration: 0.1 } },
			events: { press: ( { ui } ) => { for ( const id of ids ) ui.animate( id, 'enter' ); } },
			children: [ { type: 'Text', text: 'REPLAY', style: { width: '90%', height: 28, fontFamily: 'docs', fontSize: 16, fontWeight: 700, color: '#1b1b1f', textAlign: 'center' } } ],
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
