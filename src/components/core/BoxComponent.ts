/**

Job: Handle everything related to a BoxComponent element dimensioning and positioning

Knows: Parents and children dimensions and positions

It's worth noting that in three-mesh-ui, it's the parent Block that computes
its children position. A Block can only have either only box components (Block)
as children, or only inline components (Text, InlineBlock).

 */

import { COLUMN, COLUMN_REVERSE, contentDirection, ROW, ROW_REVERSE } from '../../utils/block-layout/ContentDirection';
import { alignItems } from '../../utils/block-layout/AlignItems';
import { justifyContent } from '../../utils/block-layout/JustifyContent';
import type { Constructor } from '../../utils/mix';
import type { MeshUIComponentInstance } from './MeshUIComponent';

export interface BoxComponentInstance {
	isBoxComponent: true;
	childrenPos: Record<number, { x: number; y: number }>;

	getInnerWidth(): number;
	getInnerHeight(): number;
	getChildrenSideSum(dimension: 'width' | 'height'): number;
	setPosFromParentRecords(): void;
	computeChildrenPosition(): void;
	getHighestChildSizeOn(direction: 'width' | 'height'): number;
	getWidth(): number;
	getHeight(): number;
}

export default function BoxComponent<TBase extends Constructor<MeshUIComponentInstance>>(Base: TBase): TBase & Constructor<BoxComponentInstance> {

	class BoxComponentMixin extends Base {

		declare isBoxComponent: true;
		declare childrenPos: Record<number, { x: number; y: number }>;
		declare childrenBoxes: ( MeshUIComponentInstance & BoxComponentInstance )[];

		constructor(...args: any[]) {

			super( ...args );

			this.isBoxComponent = true;
			this.childrenPos = {};

		}


		/** Get width of this component minus its padding */
		getInnerWidth(): number {

			const DIRECTION = this.getContentDirection();

			switch ( DIRECTION ) {

				case 'row':
				case 'row-reverse':
					return this.width! - ( ( this.padding as number ) * 2 || 0 ) || this.getChildrenSideSum( 'width' );

				case 'column':
				case 'column-reverse':
					return this.getHighestChildSizeOn( 'width' );

				default:
					console.error( `Invalid contentDirection : ${ DIRECTION }` );
					return 0;

			}

		}

		/** Get height of this component minus its padding */
		getInnerHeight(): number {

			const DIRECTION = this.getContentDirection();

			switch ( DIRECTION ) {

				case 'row':
				case 'row-reverse':
					return this.getHighestChildSizeOn( 'height' );

				case 'column':
				case 'column-reverse':
					return this.height! - ( ( this.padding as number ) * 2 || 0 ) || this.getChildrenSideSum( 'height' );

				default:
					console.error( `Invalid contentDirection : ${ DIRECTION }` );
					return 0;

			}

		}

		/**
		 * Return the sum of all this component's children sides + their margin, and the gaps between
		 * them (only ever asked for along the main axis, where the gaps are).
		 */
		getChildrenSideSum(dimension: 'width' | 'height'): number {

			const gaps = this.getGap() * Math.max( 0, this.childrenBoxes.length - 1 );
			return gaps + this.childrenBoxes.reduce( ( accu, child ) => {

				const margin = ( ( child.margin as number ) * 2 ) || 0;

				const CHILD_SIZE = ( dimension === 'width' ) ?
					( child.getWidth() + margin ) :
					( child.getHeight() + margin );

				return accu + CHILD_SIZE;

			}, 0 );

		}

		/** Look in parent record what is the instructed position for this component, then set its position */
		setPosFromParentRecords(): void {

			if ( this.parentUI && ( this.parentUI as unknown as BoxComponentInstance ).childrenPos[ this.id ] ) {

				const pos = ( this.parentUI as unknown as BoxComponentInstance ).childrenPos[ this.id ]!;
				this.position.x = pos.x;
				this.position.y = pos.y;

			}

		}

		/** Position inner elements according to dimensions and layout parameters. */
		computeChildrenPosition(): void {

			if ( this.children.length > 0 ) {

				const DIRECTION = this.getContentDirection();
				let directionalOffset: number = 0;

				switch ( DIRECTION ) {

					case ROW:
						directionalOffset = -this.getInnerWidth() / 2;
						break;

					case ROW_REVERSE:
						directionalOffset = this.getInnerWidth() / 2;
						break;

					case COLUMN:
						directionalOffset = this.getInnerHeight() / 2;
						break;

					case COLUMN_REVERSE:
						directionalOffset = -this.getInnerHeight() / 2;
						break;

				}

				const REVERSE = -Math.sign( directionalOffset );

				contentDirection( this, DIRECTION, directionalOffset, REVERSE );
				justifyContent( this, DIRECTION, directionalOffset, REVERSE );
				alignItems( this, DIRECTION );
			}

		}

		/**
		 * Returns the highest linear dimension among all the children of the passed component
		 * MARGIN INCLUDED
		 */
		getHighestChildSizeOn(direction: 'width' | 'height'): number {

			return this.childrenBoxes.reduce( ( accu, child ) => {

				const margin = ( child.margin as number ) || 0;
				const maxSize = direction === 'width' ?
					child.getWidth() + ( margin * 2 ) :
					child.getHeight() + ( margin * 2 );

				return Math.max( accu, maxSize );

			}, 0 );

		}

		/**
		 * Get width of this element
		 * With padding, without margin
		 */
		getWidth(): number {


			// This is for stretch alignment
			// @TODO : Conceive a better performant way
			if ( this.parentUI && this.parentUI.getAlignItems() === 'stretch' ) {

				const parentBox = this.parentUI as unknown as BoxComponentInstance & MeshUIComponentInstance;
				if ( parentBox.getContentDirection().indexOf( 'column' ) !== -1 ) {

					return parentBox.getWidth() - ( ( parentBox.padding as number ) * 2 || 0 );

				}

			}


			return this.width || this.getInnerWidth() + ( ( this.padding as number ) * 2 || 0 );

		}

		/**
		 * Get height of this element
		 * With padding, without margin
		 */
		getHeight(): number {

			// This is for stretch alignment
			// @TODO : Conceive a better performant way
			if ( this.parentUI && this.parentUI.getAlignItems() === 'stretch' ) {

				const parentBox = this.parentUI as unknown as BoxComponentInstance & MeshUIComponentInstance;
				if ( parentBox.getContentDirection().indexOf( 'row' ) !== -1 ) {

					return parentBox.getHeight() - ( ( parentBox.padding as number ) * 2 || 0 );

				}

			}

			return this.height || this.getInnerHeight() + ( ( this.padding as number ) * 2 || 0 );

		}

	}

	return BoxComponentMixin as unknown as TBase & Constructor<BoxComponentInstance>;

}
