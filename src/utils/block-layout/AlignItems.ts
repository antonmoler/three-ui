import { ROW } from './ContentDirection';
import { marginOf, paddingAcross } from './Edges';
import type { LayoutContainerBox, SizeMethod } from './types';

export const START = 'start';
export const CENTER = 'center';
export const END = 'end';
export const STRETCH = 'stretch'; // Still bit experimental

export type AlignItemsValue =
	| typeof START | typeof CENTER | typeof END | typeof STRETCH
	// @TODO: legacy aliases, to be removed upon 7.x.x
	| 'top' | 'right' | 'bottom' | 'left';

export function alignItems(boxComponent: LayoutContainerBox, DIRECTION: string): void {

	const ALIGNMENT = boxComponent.getAlignItems() as AlignItemsValue;
	if ( AVAILABLE_ALIGN_ITEMS.indexOf( ALIGNMENT ) === -1 ) {

		console.warn( `alignItems === '${ ALIGNMENT }' is not supported` );

	}

	let getSizeMethod: SizeMethod = 'getWidth';
	let axis: 'x' | 'y' = 'x';
	if ( DIRECTION.indexOf( ROW ) === 0 ) {

		getSizeMethod = 'getHeight';
		axis = 'y';

	}
	// Half the content box across, about its middle (computeChildrenPosition moves it for uneven padding).
	const AXIS_TARGET = ( boxComponent[ getSizeMethod ]() - paddingAcross( boxComponent, axis === 'y' ? 'height' : 'width' ) ) / 2;
	const isRow = DIRECTION.indexOf( ROW ) === 0;

	boxComponent.childrenBoxes.forEach( ( child ) => {

		// Across a row its margins are top and bottom; across a column, left and right (y and x up).
		const low = marginOf( child, isRow ? 'Bottom' : 'Left' );
		const high = marginOf( child, isRow ? 'Top' : 'Right' );
		// Centred or stretched, uneven margins move it off the middle.
		let offset: number | undefined = ( low - high ) / 2;

		switch ( ALIGNMENT ) {

			case END:
			case 'right': // @TODO : Deprecated and will be remove upon 7.x.x
			case 'bottom': // @TODO : Deprecated and will be remove upon 7.x.x
				if ( isRow ) {

					offset = - AXIS_TARGET + ( child[ getSizeMethod ]() / 2 ) + low;

				} else {

					offset = AXIS_TARGET - ( child[ getSizeMethod ]() / 2 ) - high;

				}

				break;

			case START:
			case 'left': // @TODO : Deprecated and will be remove upon 7.x.x
			case 'top': // @TODO : Deprecated and will be remove upon 7.x.x
				if ( isRow ) {

					offset = AXIS_TARGET - ( child[ getSizeMethod ]() / 2 ) - high;

				} else {

					offset = - AXIS_TARGET + ( child[ getSizeMethod ]() / 2 ) + low;

				}

				break;
		}

		boxComponent.childrenPos[ child.id ]![ axis ] = offset || 0;

	} );

}

const AVAILABLE_ALIGN_ITEMS: AlignItemsValue[] = [
	START,
	CENTER,
	END,
	STRETCH,
	'top', // @TODO: Be remove upon 7.x.x
	'right', // @TODO: Be remove upon 7.x.x
	'bottom', // @TODO: Be remove upon 7.x.x
	'left' // @TODO: Be remove upon 7.x.x
];
