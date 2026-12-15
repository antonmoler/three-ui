import type { UINode } from '@antonmoler/three-ui/declarative';
import { mountDescriptorDemo } from './runtime.js';

const colors = [ '#f69ddc', '#d990c3', '#c890d6', '#b975a5' ];

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', opacity: 0, alignItems: 'center', justifyContent: 'center' },
	children: [
		{
			type: 'Panel',
			style: {
				display: 'grid',
				gridTemplateColumns: 2,
				width: '84%',
				height: '76%',
				gap: 16,
				opacity: 0,
			},
			children: colors.map( (color, index): UINode => ( {
				type: 'Button',
				id: `choice-${ index + 1 }`,
				focusable: true,
				style: { width: '100%', height: '100%', backgroundColor: color, opacity: 1, borderRadius: 22 },
				animation: {
					hover: { to: { scale: 1.06 }, duration: 0.16 },
					leave: { to: { scale: 1 }, duration: 0.16 },
					click: { to: { scale: 0.9 }, duration: 0.1, yoyo: true, repeat: 1 },
				},
				events: {
					pointerEnter: ({ target }) => target.animate( 'hover' ),
					pointerLeave: ({ target }) => target.animate( 'leave' ),
					focus: ({ target }) => target.animate( 'hover' ),
					blur: ({ target }) => target.animate( 'leave' ),
					press: ({ target }) => target.animate( 'click' ),
				},
			} ) ),
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
