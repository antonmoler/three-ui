import type { UIDeclarativeStyle, UINode } from '@three/ui/declarative';
import { mountDescriptorDemo } from './runtime.js';

const colors = [ '#f69ddc', '#a987ff', '#62d6ff' ];

const flexExample = (title: string, style: UIDeclarativeStyle): UINode => ( {
	type: 'Panel',
	style: {
		width: '100%',
		height: '100%',
		padding: 10,
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'space-between',
		backgroundColor: '#24232e',
		opacity: 0.94,
		borderRadius: 16,
	},
	children: [
		{
			type: 'Text',
			text: title,
			style: { width: '96%', height: 24, fontFamily: 'docs', fontSize: 13, fontWeight: 600, color: '#ffffff', textAlign: 'center' },
		},
		{
			type: 'Panel',
			style: {
				width: '94%',
				height: '68%',
				padding: 8,
				backgroundColor: '#17171e',
				opacity: 1,
				borderRadius: 10,
				...style,
			},
			children: colors.map( (backgroundColor, index): UINode => ( {
				type: 'Panel',
				style: {
					width: style.flexDirection?.startsWith( 'column' ) ? 38 + index * 8 : 28,
					height: style.flexDirection?.startsWith( 'column' ) ? 22 : 28 + index * 7,
					margin: 3,
					backgroundColor,
					opacity: 1,
					borderRadius: 7,
				},
			} ) ),
		},
	],
} );

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', padding: 22, opacity: 0, alignItems: 'center', justifyContent: 'center' },
	children: [
		{
			type: 'Panel',
			style: { display: 'grid', gridTemplateColumns: 3, width: '94%', height: '84%', gap: 14, opacity: 0 },
			children: [
				flexExample( 'row / flex-start / center', { flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'center' } ),
				flexExample( 'row / space-between / stretch', { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'stretch' } ),
				flexExample( 'row-reverse / space-around', { flexDirection: 'row-reverse', justifyContent: 'space-around', alignItems: 'flex-end' } ),
				flexExample( 'column / center / flex-start', { flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start' } ),
				flexExample( 'column / space-evenly / center', { flexDirection: 'column', justifyContent: 'space-evenly', alignItems: 'center' } ),
				flexExample( 'column-reverse / space-between', { flexDirection: 'column-reverse', justifyContent: 'space-between', alignItems: 'flex-end' } ),
			],
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
