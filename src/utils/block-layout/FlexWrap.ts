import { COLUMN_REVERSE, contentDirection, ROW, ROW_REVERSE } from './ContentDirection';
import { justifyContent } from './JustifyContent';
import { alignItems } from './AlignItems';
import { marginAcross, paddingAcross, paddingOf, type Edged } from './Edges';
import type { LayoutChildBox, LayoutContainerBox } from './types';

export const NOWRAP = 'nowrap';
export const WRAP = 'wrap';

export type FlexWrapValue = typeof NOWRAP | typeof WRAP;

/**
 * `flexWrap: 'wrap'`: children go on as many lines as the main axis needs, each line laid out
 * as a flex container of its own (direction, gap, justifyContent, alignItems within the line),
 * the lines stacked across, `gap` apart, from the start of the cross axis (top of rows, left of
 * columns) — or its middle or end, as `alignItems` is `center` or `end`.
 */
export function flexWrap(container: LayoutContainerBox, DIRECTION: string): void {

	const isRow = DIRECTION.indexOf( ROW ) === 0;
	const main = isRow ? 'width' : 'height';
	const cross = isRow ? 'height' : 'width';
	const GAP = container.getGap();
	const INNER_MAIN = isRow ? container.getInnerWidth() : container.getInnerHeight();

	// Break into lines: a child that would go past the end starts the next one (never alone).
	const lines: LayoutChildBox[][] = [];
	let line: LayoutChildBox[] = [];
	let used = 0;
	for ( const child of container.childrenBoxes ) {

		const size = sizeOn( child, main ) + marginAcross( child, main );
		const next = line.length ? used + GAP + size : size;
		if ( line.length && next > INNER_MAIN + 1e-6 ) {

			lines.push( line );
			line = [];
			used = size;

		} else used = next;
		line.push( child );

	}
	if ( line.length ) lines.push( line );

	const crossSizes = lines.map( items => items.reduce( ( max, child ) => Math.max( max, sizeOn( child, cross ) + marginAcross( child, cross ) ), 0 ) );
	const stack = crossSizes.reduce( ( sum, size ) => sum + size, 0 ) + GAP * ( lines.length - 1 );
	const own = ( isRow ? container.getHeight() : container.getWidth() ) - paddingAcross( container, cross );
	const INNER_CROSS = own > 0 ? own : stack;
	const ALIGN = container.getAlignItems();
	const free = INNER_CROSS - stack;
	let along = ALIGN === 'center' ? free / 2 : ALIGN === 'end' || ALIGN === 'bottom' || ALIGN === 'right' ? free : 0;

	// Main-axis start, as computeChildrenPosition finds it.
	const START = DIRECTION === ROW ? -INNER_MAIN / 2
		: DIRECTION === ROW_REVERSE ? INNER_MAIN / 2
			: DIRECTION === COLUMN_REVERSE ? -INNER_MAIN / 2 : INNER_MAIN / 2;
	const REVERSE = -Math.sign( START );

	lines.forEach( ( items, index ) => {

		const lineCross = crossSizes[ index ]!;
		const box = lineBox( container, items, cross, lineCross );
		contentDirection( box, DIRECTION, START, REVERSE );
		justifyContent( box, DIRECTION, START, REVERSE );
		alignItems( box, DIRECTION );

		// Its line's middle, from the content box's: rows go down (y up), columns go right.
		const middle = along + lineCross / 2;
		for ( const child of items ) {

			const pos = container.childrenPos[ child.id ]!;
			if ( isRow ) pos.y += INNER_CROSS / 2 - middle;
			else pos.x += middle - INNER_CROSS / 2;

		}
		along += lineCross + GAP;

	} );

}

function sizeOn(box: LayoutChildBox, dimension: 'width' | 'height'): number {

	return dimension === 'width' ? box.getWidth() : box.getHeight();

}

/** One line, as a container of its own: the line's children, its cross size, the container's padding. */
function lineBox(container: LayoutContainerBox, items: LayoutChildBox[], cross: 'width' | 'height', lineCross: number): LayoutContainerBox {

	const edges: Edged = {
		paddingTop: paddingOf( container, 'Top' ),
		paddingRight: paddingOf( container, 'Right' ),
		paddingBottom: paddingOf( container, 'Bottom' ),
		paddingLeft: paddingOf( container, 'Left' ),
	};
	const crossSize = () => lineCross + paddingAcross( edges, cross );
	const box: LayoutContainerBox = {
		...edges,
		childrenBoxes: items,
		childrenPos: container.childrenPos,
		getWidth: cross === 'width' ? crossSize : () => container.getWidth(),
		getHeight: cross === 'height' ? crossSize : () => container.getHeight(),
		getInnerWidth: () => container.getInnerWidth(),
		getInnerHeight: () => container.getInnerHeight(),
		getJustifyContent: () => container.getJustifyContent(),
		getAlignItems: () => container.getAlignItems(),
		getGap: () => container.getGap(),
		getChildrenSideSum: side => GAPS( container, items ) + items.reduce( ( sum, child ) => sum + sizeOn( child, side ) + marginAcross( child, side ), 0 ),
	};
	return box;

}

function GAPS(container: LayoutContainerBox, items: LayoutChildBox[]): number {

	return container.getGap() * Math.max( 0, items.length - 1 );

}
