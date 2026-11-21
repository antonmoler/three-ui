import type { LayoutContainerBox } from './types';

export const START = 'start';
export const CENTER = 'center';
export const END = 'end';
export const SPACE_AROUND = 'space-around';
export const SPACE_BETWEEN = 'space-between';
export const SPACE_EVENLY = 'space-evenly';

export type JustifyContentValue =
	| typeof START | typeof CENTER | typeof END
	| typeof SPACE_AROUND | typeof SPACE_BETWEEN | typeof SPACE_EVENLY;

export function justifyContent(boxComponent: LayoutContainerBox, direction: string, startPos: number, REVERSE: number): void {

	const JUSTIFICATION = boxComponent.getJustifyContent();
	if ( AVAILABLE_JUSTIFICATIONS.indexOf( JUSTIFICATION as JustifyContentValue ) === -1 ) {

		console.warn( `justifyContent === '${ JUSTIFICATION }' is not supported` );

	}

	const side = direction.indexOf( 'row' ) === 0 ? 'width' : 'height';
	const usedDirectionSpace = boxComponent.getChildrenSideSum( side );

	const INNER_SIZE = side === 'width' ? boxComponent.getInnerWidth() : boxComponent.getInnerHeight();
	const remainingSpace = INNER_SIZE - usedDirectionSpace;

	// Items Offset
	const axisOffset = ( startPos * 2 ) - ( usedDirectionSpace * Math.sign( startPos ) );
	// const axisOffset = ( startPos * 2 ) - ( usedDirectionSpace * REVERSE );
	const justificationOffset = _getJustificationOffset( JUSTIFICATION as JustifyContentValue, axisOffset );

	// Items margin
	const justificationMargins = _getJustificationMargin( boxComponent.childrenBoxes, remainingSpace, JUSTIFICATION as JustifyContentValue, REVERSE );

	// Apply
	const axis: 'x' | 'y' = direction.indexOf( 'row' ) === 0 ? 'x' : 'y';
	boxComponent.childrenBoxes.forEach( ( child, childIndex ) => {

		boxComponent.childrenPos[ child.id ]![ axis ] -= justificationOffset - justificationMargins[ childIndex ]!;

	} );
}

const AVAILABLE_JUSTIFICATIONS: JustifyContentValue[] = [
	START,
	CENTER,
	END,
	SPACE_AROUND,
	SPACE_BETWEEN,
	SPACE_EVENLY
];

function _getJustificationOffset(justification: JustifyContentValue, axisOffset: number): number {

	// Only end and center have justification offset
	switch ( justification ) {

		case END:
			return axisOffset;

		case CENTER:
			return axisOffset / 2;
	}

	return 0;
}

function _getJustificationMargin(
	items: { length: number },
	spaceToDistribute: number,
	justification: JustifyContentValue,
	reverse: number,
): number[] {

	const justificationMargins: number[] = Array( items.length ).fill( 0 );

	if ( spaceToDistribute > 0 ) {

		// Only space-*  have justification margin betweem items
		switch ( justification ) {

			case SPACE_BETWEEN:
				// only one children would act as start
				if ( items.length > 1 ) {

					const margin = spaceToDistribute / ( items.length - 1 ) * reverse;
					// set this margin for any children

					// except for first child
					justificationMargins[ 0 ] = 0;

					for ( let i = 1; i < items.length; i++ ) {

						justificationMargins[ i ] = margin * i;

					}

				}

				break;

			case SPACE_EVENLY:
				// only one children would act as start
				if ( items.length > 1 ) {

					const margin = spaceToDistribute / ( items.length + 1 ) * reverse;

					// set this margin for any children
					for ( let i = 0; i < items.length; i++ ) {

						justificationMargins[ i ] = margin * ( i + 1 );

					}

				}

				break;

			case SPACE_AROUND:
				// only one children would act as start
				if ( items.length > 1 ) {

					const margin = spaceToDistribute / ( items.length ) * reverse;

					const start = margin / 2;
					justificationMargins[ 0 ] = start;

					// set this margin for any children
					for ( let i = 1; i < items.length; i++ ) {

						justificationMargins[ i ] = start + margin * i;

					}

				}

				break;

		}

	}

	return justificationMargins;

}
