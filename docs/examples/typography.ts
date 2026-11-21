import type { UIDeclarativeStyle, UINode } from '@three/ui/declarative';
import { mountDescriptorDemo } from './runtime.js';

const sample = (title: string, text: string, textStyle: UIDeclarativeStyle): UINode => ( {
	type: 'Panel',
	style: {
		width: '100%',
		height: '100%',
		padding: 10,
		flexDirection: 'column',
		justifyContent: 'space-between',
		alignItems: 'stretch',
		backgroundColor: '#24232e',
		opacity: 0.94,
		borderRadius: 16,
	},
	children: [
		{
			type: 'Text',
			text: title,
			style: { width: '100%', height: 22, fontFamily: 'docs', fontSize: 12, fontWeight: 600, color: '#aaa6b2', textAlign: 'left' },
		},
		{
			type: 'Text',
			text,
			style: { width: '100%', height: '68%', fontFamily: 'docs', fontSize: 22, color: '#ffffff', textAlign: 'center', ...textStyle },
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
				sample( 'fontSize', 'Small / LARGE', { fontSize: 26, color: '#f69ddc' } ),
				sample( 'fontWeight', 'Bold 700', { fontSize: 27, fontWeight: 700 } ),
				sample( 'outline', 'PLAY NOW', { fontSize: 27, fontWeight: 700, textStrokeWidth: 2, textStrokeColor: '#000000', color: '#ffb8e8' } ),
				sample( 'letterSpacing', 'SPACED', { fontSize: 22, letterSpacing: 4, color: '#a987ff' } ),
				sample( 'textAlign: left', 'Mesh text aligned to the left edge', { fontSize: 17, textAlign: 'left', color: '#62d6ff' } ),
				sample( 'textAlign: right', 'Dynamic score: 12 480', { fontSize: 19, textAlign: 'right', color: '#ffcf70' } ),
			],
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
