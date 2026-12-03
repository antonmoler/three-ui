import { marginOf, type Side } from './Edges';
import type { LayoutContainerBox, SizeMethod } from './types';

export const ROW = 'row';
export const ROW_REVERSE = 'row-reverse';
export const COLUMN = 'column';
export const COLUMN_REVERSE = 'column-reverse';

export type ContentDirectionValue = typeof ROW | typeof ROW_REVERSE | typeof COLUMN | typeof COLUMN_REVERSE;

export function contentDirection(container: LayoutContainerBox, DIRECTION: string, startPos: number, REVERSE: number): void {

	// end to end children, `gap` apart
	let accu = startPos;
	const GAP = container.getGap();

	let childGetSize: SizeMethod = 'getWidth';
	let axisPrimary: 'x' | 'y' = 'x';
	let axisSecondary: 'x' | 'y' = 'y';
	// The sides a child's margin comes before and after it, in the order children are laid.
	let leading: Side = DIRECTION === ROW_REVERSE ? 'Right' : 'Left';
	let trailing: Side = DIRECTION === ROW_REVERSE ? 'Left' : 'Right';

	if ( DIRECTION.indexOf( COLUMN ) === 0 ) {

		childGetSize = 'getHeight';
		axisPrimary = 'y';
		axisSecondary = 'x';
		leading = DIRECTION === COLUMN_REVERSE ? 'Bottom' : 'Top';
		trailing = DIRECTION === COLUMN_REVERSE ? 'Top' : 'Bottom';

	}

	// Refactor reduce into fori in order to get rid of this keyword
	for ( let i = 0; i < container.childrenBoxes.length; i++ ) {

		const child = container.childrenBoxes[ i ]!;

		const CHILD_ID = child.id;
		const CHILD_SIZE = child[ childGetSize ]();

		if ( i > 0 ) accu += GAP * REVERSE;
		accu += marginOf( child, leading ) * REVERSE;

		container.childrenPos[ CHILD_ID ] = {
			[ axisPrimary ]: accu + ( ( CHILD_SIZE / 2 ) * REVERSE ),
			[ axisSecondary ]: 0
		} as { x: number; y: number };

		// update accu for next children
		accu += ( REVERSE * ( CHILD_SIZE + marginOf( child, trailing ) ) );

	}

}
