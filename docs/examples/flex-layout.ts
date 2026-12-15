import type { UIDeclarativeStyle, UINode } from '@antonmoler/three-ui/declarative';
import { mountDescriptorDemo } from './runtime.js';

const colors = [ '#f69ddc', '#a987ff', '#62d6ff' ];

/** Three coloured boxes; across a `stretch` container they have no size of their own that way. */
const boxes = (style: UIDeclarativeStyle): UINode[] => {

	const column = style.flexDirection?.startsWith( 'column' );
	const stretch = style.alignItems === 'stretch';
	return colors.map( (backgroundColor, index): UINode => ( {
		type: 'Panel',
		style: {
			...( column ? { height: 22 } : { width: 28 } ),
			// Across: a size of its own, unless the container stretches it.
			...( stretch ? {} : column ? { width: 38 + index * 8 } : { height: 28 + index * 7 } ),
			margin: 3,
			backgroundColor,
			opacity: 1,
			borderRadius: 7,
		},
	} ) );

};

const flexExample = (title: string, style: UIDeclarativeStyle, children: UINode[] = boxes( style )): UINode => ( {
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
			children,
		},
	],
} );

const chip = (backgroundColor: string, style: UIDeclarativeStyle = {}): UINode => ( {
	type: 'Panel', style: { width: 30, height: 30, backgroundColor, opacity: 1, borderRadius: 7, ...style },
} );

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', padding: 22, opacity: 0, alignItems: 'center', justifyContent: 'center' },
	children: [
		{
			type: 'Panel',
			style: { display: 'grid', gridTemplateColumns: 3, width: '94%', height: '90%', gap: 12, opacity: 0 },
			children: [
				flexExample( 'row / flex-start / center', { flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'center' } ),
				flexExample( 'row / space-between / stretch', { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'stretch' } ),
				flexExample( 'row-reverse / space-around', { flexDirection: 'row-reverse', justifyContent: 'space-around', alignItems: 'flex-end' } ),
				flexExample( 'column / center / flex-start', { flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start' } ),
				flexExample( 'column / space-evenly / center', { flexDirection: 'column', justifyContent: 'space-evenly', alignItems: 'center' } ),
				flexExample( 'column-reverse / space-between', { flexDirection: 'column-reverse', justifyContent: 'space-between', alignItems: 'flex-end' } ),
				// Spare room shared 1 : 2, on top of each one's own width.
				flexExample( 'flexGrow: 0 / 1 / 2', { flexDirection: 'row', alignItems: 'center', gap: 6 }, [
					chip( colors[ 0 ]! ),
					chip( colors[ 1 ]!, { flexGrow: 1 } ),
					chip( colors[ 2 ]!, { flexGrow: 2 } ),
				] ),
				// As many to a row as fit, the rest below, each row centred.
				flexExample( 'flexWrap: wrap', { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-start', gap: 6 },
					Array.from( { length: 9 }, ( _, index ) => chip( colors[ index % colors.length ]! ) ) ),
				// No width or height: the badge is as big as its icon and its text, plus padding.
				flexExample( 'size from content', { justifyContent: 'center', alignItems: 'center' }, [ {
					type: 'Panel',
					style: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, backgroundColor: '#2f2d3b', opacity: 1, borderRadius: 12 },
					children: [
						chip( colors[ 0 ]!, { width: 20, height: 20, borderRadius: 10 } ),
						{ type: 'Text', text: 'x250', style: { fontFamily: 'docs', fontSize: 18, fontWeight: 700, color: '#ffffff' } },
					],
				} ] ),
			],
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
