import Block from '../components/Block.js';
import type { BlockOptions } from '../components/core/MeshUIComponent.js';

export interface ScrollViewOptions extends BlockOptions {
	onScroll?: (offset: number) => void;
}

/**
 * A clipped, scrollable container. `this` is the viewport (real
 * `hiddenOverflow: true`, so children outside its bounds are actually
 * clipped by the library's own clipping-plane system — not a fake visual
 * effect); `container` is the single child that actually moves. Only vertical
 * scroll is modeled (the common case); wire up a second axis yourself if you
 * need it (same shape, just `.x` instead of `.y`).
 *
 * Like `Slider`/`Switch`, dragging isn't wired up here — call `scrollBy()`/
 * `scrollTo()` from your own drag or wheel handler.
 */
export default class ScrollView extends Block {

	readonly container: Block;
	onScroll?: (offset: number) => void;

	/** Current scroll offset in the same px units as `.position`, `0` at the
	 *  top. Named `scrollOffset` (not `offset`) — `offset` is already this
	 *  library's own z-depth-stacking option (`MeshUIOptions.offset`). */
	scrollOffset = 0;

	constructor(options?: ScrollViewOptions) {

		const { onScroll, ...blockOptions } = options ?? {};

		super( { hiddenOverflow: true, ...blockOptions } );

		this.onScroll = onScroll;

		this.container = new Block( { width: 0, height: 0, backgroundOpacity: 0 } );
		this.container.autoLayout = false;
		this.add( this.container );

	}

	scrollTo(offset: number): void {

		const max = this.maxScroll();
		this.scrollOffset = Math.min( max, Math.max( 0, offset ) );
		this.container.position.y = this.scrollOffset;
		this.onScroll?.( this.scrollOffset );

	}

	scrollBy(delta: number): void {

		this.scrollTo( this.scrollOffset + delta );

	}

	/** How far `container` can scroll before its bottom edge reaches the
	 *  viewport's bottom edge — `0` if container is shorter than the viewport. */
	maxScroll(): number {

		const viewportH = this.height ?? 0;
		const contentH = this.container.height ?? 0;

		return Math.max( 0, contentH - viewportH );

	}

}
