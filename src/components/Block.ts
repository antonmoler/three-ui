import { Object3D, Vector2 } from 'three';

import BoxComponent, { type BoxComponentInstance } from './core/BoxComponent.js';
import InlineManager, { type InlineManagerInstance } from './core/InlineManager.js';
import MeshUIComponent, { type MeshUIComponentInstance, type MeshUIOptions } from './core/MeshUIComponent.js';
import MaterialManager, { type MaterialManagerInstance } from './core/MaterialManager.js';

import Frame from '../content/Frame.js';
import { mix } from '../utils/mix.js';
import type { Constructor } from '../utils/mix';

/**
 * The composed base class's real instance shape — the `mix()` overloads
 * *can* infer this automatically for simpler chains, but 4-deep composition
 * against the full `MeshUIComponentInstance` surface hits real TS generic
 * variance limits (verified: it fails to resolve cleanly). Casting the
 * composed constructor to its known-correct shape directly is the standard
 * TS mixin pattern (see the TS Handbook's own mixins guide) and is exactly
 * as honest as the per-mixin `as unknown as` casts already used throughout
 * this codebase at mixin boundaries.
 */
const BlockBase = ( mix.withBase( Object3D ) as unknown as ( ...mixins: unknown[] ) => unknown )(
	BoxComponent,
	InlineManager,
	MaterialManager,
	MeshUIComponent
) as unknown as Constructor<Object3D & MeshUIComponentInstance & BoxComponentInstance & InlineManagerInstance & MaterialManagerInstance>;

/**

Job:
- Update a Block component
- Calls BoxComponent's API to position its children box components
- Calls InlineManager's API to position its children inline components
- Call creation and update functions of its background planes

 */
export default class Block extends BlockBase {

	override isBlock = true;

	override size = new Vector2( 1, 1 );

	frame: Frame;

	// `_fitFontSize` isn't set by Block itself — InlineManager's best-fit
	// calculations read/write it on whichever children are text-ish. Declared
	// here (rather than widening MeshUIComponentInstance globally) since only
	// InlineManager's algorithms touch it.
	declare _fitFontSize?: number;

	constructor(options?: MeshUIOptions) {

		super( options );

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

	////////////
	//  UPDATE
	////////////

	parseParams(): void {

		const bestFit = this.getBestFit();

		if ( bestFit != 'none' && this.childrenTexts.length ) {

			this.calculateBestFit( bestFit );

		} else {

			this.childrenTexts.forEach( child => {

				( child as unknown as { _fitFontSize?: number } )._fitFontSize = undefined;

			} );
		}
	}

	updateLayout(): void {

		// Get temporary dimension

		const WIDTH = this.getWidth();

		const HEIGHT = this.getHeight();

		if ( !WIDTH || !HEIGHT ) {

			console.warn( 'Block got no dimension from its parameters or from children parameters' );
			return;

		}

		this.size.set( WIDTH, HEIGHT );
		this.frame.scale.set( WIDTH, HEIGHT, 1 );

		if ( this.frame ) this.updateBackgroundMaterial();

		const uiRenderOrder = this.userData.uiRenderOrder;
		this.frame.renderOrder = typeof uiRenderOrder === 'number' ? uiRenderOrder : this.getParentsNumber();

		// Position this element according to earlier parent computation.
		// Delegate to BoxComponent.

		if ( this.autoLayout ) {

			this.setPosFromParentRecords();

		}

		// Position inner elements according to dimensions and layout parameters.
		// Delegate to BoxComponent.

		if ( this.childrenInlines.length ) {

			this.computeInlinesPosition();

		}

		this.computeChildrenPosition();

		// We check if this block is the root component,
		// because most of the time the user wants to set the
		// root component's z position themselves
		if ( this.parentUI ) {

			this.position.z = this.getOffset();

		}

	}

	//

	updateInner(): void {

		// We check if this block is the root component,
		// because most of the time the user wants to set the
		// root component's z position themselves
		if ( this.parentUI ) {

			this.position.z = this.getOffset();

		}

		if ( this.frame ) this.updateBackgroundMaterial();

	}

}
