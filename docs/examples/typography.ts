import type { UIDeclarativeStyle, UINode, UIText } from '@antonmoler/three-ui/declarative';
import { mountDescriptorDemo } from './runtime.js';

const sample = (title: string, text: UIText, textStyle: UIDeclarativeStyle, body?: UINode): UINode => ( {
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
		body ?? {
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
				// Spans: each its own colour and size, laid out (and wrapped) as one text.
				sample( 'rich text (spans)', [
					{ text: 'TAP ' },
					{ text: 'HERE', style: { color: '#ffd93b', fontSize: 30, fontWeight: 700 } },
					{ text: ' TO WIN' },
				], { fontSize: 22 } ),
				// Too long for its box at 26: shrunk till it fits, never broken mid-word.
				sample( 'textFit: shrink', 'Collect all the stars before the timer runs out', { fontSize: 26, textFit: 'shrink', color: '#62d6ff' } ),
				// No width or height: the plate is as big as its letters plus padding.
				sample( 'size from content', '', {}, {
					type: 'Panel',
					style: { width: '100%', height: '68%', justifyContent: 'center', alignItems: 'center', opacity: 0 },
					children: [ {
						type: 'Text',
						text: '+250 coins',
						style: { fontFamily: 'docs', fontSize: 20, fontWeight: 700, color: '#1b1b1f', padding: 10, backgroundColor: '#ffcf70', borderRadius: 12 },
					} ],
				} ),
			],
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
