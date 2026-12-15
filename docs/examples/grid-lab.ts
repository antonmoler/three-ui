import type { UINode } from '@antonmoler/three-ui/declarative';
import { mountDescriptorDemo } from './runtime.js';

const palette = [ '#f69ddc', '#a987ff', '#62d6ff', '#ffcf70', '#8ee6ae', '#ff8e9e' ];
const items = Array.from( { length: 60 }, (_, index): UINode => ( {
	type: 'Button',
	id: `performance-cell-${ index + 1 }`,
	focusable: true,
	style: {
		width: '88%',
		height: '82%',
		backgroundColor: palette[ index % palette.length ]!,
		opacity: 0.94,
		borderRadius: 8,
	},
	animation: {
		hover: { to: { scale: 1.12 }, duration: 0.12 },
		leave: { to: { scale: 1 }, duration: 0.12 },
		press: { to: { scale: 0.82 }, duration: 0.07 },
		release: { to: { scale: 1.12 }, duration: 0.09 },
	},
	events: {
		pointerEnter: ( { target } ) => target.animate( 'hover' ),
		pointerLeave: ( { target } ) => target.animate( 'leave' ),
		focus: ( { target } ) => target.animate( 'hover' ),
		blur: ( { target } ) => target.animate( 'leave' ),
	},
} ) );

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', padding: 22, opacity: 0, flexDirection: 'column', alignItems: 'center', justifyContent: 'space-around' },
	children: [
		{
			type: 'Text', text: '60 INTERACTIVE ITEMS / ONE POINTER DISPATCHER',
			style: { width: '90%', height: 36, fontFamily: 'docs', fontSize: 18, fontWeight: 700, color: '#ffffff', textAlign: 'center', textStrokeWidth: 1, textStrokeColor: '#000000' },
		},
		{
			type: 'Panel',
			style: { display: 'grid', gridTemplateColumns: 10, width: '92%', height: '76%', gap: 7, padding: 10, backgroundColor: '#24232e', opacity: 0.92, borderRadius: 18 },
			children: items,
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
