import type { UIDeclarativeStyle, UINode } from '@three/ui/declarative';
import { mountDescriptorDemo } from './runtime.js';

const label = (text: string): UINode => ( {
	type: 'Text',
	text,
	style: {
		width: '92%',
		height: 24,
		fontFamily: 'docs',
		fontSize: 14,
		fontWeight: 600,
		color: '#ffffff',
		textAlign: 'center',
	},
} );

const card = (title: string, sampleStyle: UIDeclarativeStyle, children?: UINode[]): UINode => ( {
	type: 'Panel',
	style: {
		width: '100%',
		height: '100%',
		padding: 10,
		flexDirection: 'column',
		justifyContent: 'space-between',
		alignItems: 'center',
		backgroundColor: '#24232e',
		opacity: 0.94,
		borderRadius: 16,
	},
	children: [
		label( title ),
		{
			type: 'Panel',
			style: sampleStyle,
			children,
		},
	],
} );

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', padding: 22, opacity: 0, alignItems: 'center', justifyContent: 'center' },
	children: [
		{
			type: 'Panel',
			style: { display: 'grid', gridTemplateColumns: 3, width: '94%', height: '82%', gap: 14, opacity: 0 },
			children: [
				card( 'Fixed size', { width: 116, height: 58, backgroundColor: '#f69ddc', opacity: 1 } ),
				card( 'Rounded', { width: '72%', height: 62, backgroundColor: '#a987ff', opacity: 1, borderRadius: 26 } ),
				card( 'Border', { width: '72%', height: 62, backgroundColor: '#1b1b1f', opacity: 1, borderColor: '#f69ddc', borderOpacity: 1, borderWidth: 3, borderRadius: 14 } ),
				card( 'Opacity', { width: '72%', height: 62, backgroundColor: '#62d6ff', opacity: 0.42, borderRadius: 14 } ),
				card( 'Aspect ratio', { width: '72%', aspectRatio: 2.4, backgroundColor: '#ffb86b', opacity: 1, borderRadius: 12 } ),
				card(
					'Padding + child',
					{ width: '76%', height: 72, padding: 10, backgroundColor: '#34313f', opacity: 1, borderRadius: 16, alignItems: 'stretch' },
					[ { type: 'Panel', style: { width: '100%', height: '100%', backgroundColor: '#f69ddc', opacity: 1, borderRadius: 9 } } ],
				),
			],
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
