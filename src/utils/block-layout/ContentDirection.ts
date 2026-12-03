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

	if ( DIRECTION.indexOf( COLUMN ) === 0 ) {

		childGetSize = 'getHeight';
		axisPrimary = 'y';
		axisSecondary = 'x';

	}

	// Refactor reduce into fori in order to get rid of this keyword
	for ( let i = 0; i < container.childrenBoxes.length; i++ ) {

		const child = container.childrenBoxes[ i ]!;

		const CHILD_ID = child.id;
		const CHILD_SIZE = child[ childGetSize ]();
		const CHILD_MARGIN = child.margin || 0;

		if ( i > 0 ) accu += GAP * REVERSE;
		accu += CHILD_MARGIN * REVERSE;

		container.childrenPos[ CHILD_ID ] = {
			[ axisPrimary ]: accu + ( ( CHILD_SIZE / 2 ) * REVERSE ),
			[ axisSecondary ]: 0
		} as { x: number; y: number };

		// update accu for next children
		accu += ( REVERSE * ( CHILD_SIZE + CHILD_MARGIN ) );

	}

}
