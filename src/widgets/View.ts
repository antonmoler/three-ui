import Block from '../components/Block.js';
import type { BlockOptions } from '../components/core/MeshUIComponent.js';

/**
 * A plain container widget — semantically "just a box to lay other things
 * out in" (the RN/CSS `View`/`div` equivalent). Structurally identical to
 * `Block`; this subclass exists so the widget-kit has its own named entry
 * point and a place to grow container-specific behavior later without
 * touching `Block` itself (which the rest of the library also builds on).
 */
export default class View extends Block {

	constructor(options?: BlockOptions) {

		super( options );

	}

}
