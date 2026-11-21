import { Object3D, Vector2 } from 'three';

import InlineComponent, { type InlineComponentInstance } from './core/InlineComponent.js';
import BoxComponent, { type BoxComponentInstance } from './core/BoxComponent.js';
import InlineManager, { type InlineManagerInstance } from './core/InlineManager.js';
import MeshUIComponent, { type MeshUIComponentInstance, type MeshUIOptions } from './core/MeshUIComponent.js';
import MaterialManager, { type MaterialManagerInstance } from './core/MaterialManager.js';

import Frame from '../content/Frame.js';
import { mix } from '../utils/mix.js';
import type { Constructor } from '../utils/mix';
import type { Glyph } from '../utils/inline-layout/types';

/** See Block.ts for why this is a direct cast instead of relying on `mix()`'s
 *  own generic overload inference. */
const InlineBlockBase = ( mix.withBase( Object3D ) as unknown as ( ...mixins: unknown[] ) => unknown )(
	InlineComponent,
	BoxComponent,
	InlineManager,
	MaterialManager,
	MeshUIComponent
) as unknown as Constructor<Object3D & MeshUIComponentInstance & InlineComponentInstance & BoxComponentInstance & InlineManagerInstance & MaterialManagerInstance>;

/**
 * Job:
 * - computing its own size according to user measurements or content measurement
 * - creating an 'inlines' object with info, so that the parent component can organise it along with other inlines
 *
 * Knows:
 * - Its measurements parameter
 * - Parent block
 */
export default class InlineBlock extends InlineBlockBase {

	override isInline = true as const;
	override isInlineBlock = true;

	override size = new Vector2( 1, 1 );

	frame: Frame;
	declare inlines: Glyph[];

	constructor(options?: MeshUIOptions) {

		super( options );

		this.isInlineBlock = true;

		//

		this.size = new Vector2( 1, 1 );

		this.frame = new Frame( this.getBackgroundMaterial() );

		// This is for hiddenOverflow to work
		this.frame.onBeforeRender = () => {

			const clippable = this as unknown as { updateClippingPlanes?: () => void };
			if ( clippable.updateClippingPlanes ) {

				clippable.updateClippingPlanes();

			}

		};

		this.add( this.frame );

		// Lastly set the options parameters to this object, which will trigger an update

		this.set( options ?? {} );

	}

	///////////
	// UPDATES
	///////////

	parseParams(): void {

		// Get image dimensions

		if ( !this.width ) console.warn( 'inlineBlock has no width. Set to 0.3 by default' );
		if ( !this.height ) console.warn( 'inlineBlock has no height. Set to 0.3 by default' );

		this.inlines = [ {
			height: this.height || 0.3,
			width: this.width || 0.3,
			anchor: 0,
			lineBreak: 'possible',
			offsetX: 0,
			offsetY: 0,
		} ] as Glyph[];

	}

	//


	/**
	 * Create text content
	 *
	 * At this point, text.inlines should have been modified by the parent
	 * component, to add xOffset and yOffset properties to each inlines.
	 * This way, TextContent knows were to position each character.
	 *
	 */
	updateLayout(): void {

		const WIDTH = this.getWidth();
		const HEIGHT = this.getHeight();

		if ( this.inlines ) {

			const options = this.inlines[ 0 ]!;

			// basic translation to put the plane's left bottom corner at the center of its space
			this.position.set( options.width / 2, options.height / 2, 0 );

			// translation required by inlineManager to position this component inline
			this.position.x += options.offsetX;
			this.position.y += options.offsetY;

		}

		this.size.set( WIDTH, HEIGHT );
		this.frame.scale.set( WIDTH, HEIGHT, 1 );

		if ( this.frame ) this.updateBackgroundMaterial();

		const uiRenderOrder = this.userData.uiRenderOrder;
		this.frame.renderOrder = typeof uiRenderOrder === 'number' ? uiRenderOrder : this.getParentsNumber();

		// Position inner elements according to dimensions and layout parameters.
		// Delegate to BoxComponent.

		if ( this.childrenInlines.length ) {

			this.computeInlinesPosition();

		}

		this.computeChildrenPosition();

		this.position.z = this.getOffset();

	}

	//

	updateInner(): void {

		this.position.z = this.getOffset();

		if ( this.frame ) this.updateBackgroundMaterial();

	}

}
