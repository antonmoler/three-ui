import Block from '../components/Block.js';
import type { BlockOptions } from '../components/core/MeshUIComponent.js';

export interface ModalOptions extends BlockOptions {
	onClose?: () => void;
	/** Adds a full-screen backdrop `Block` behind the modal container, sized to
	 *  `backdropSize` (default `{width: 2000, height: 2000}` — oversized on
	 *  purpose since this library has no viewport-size concept of its own;
	 *  resize it to your actual screen size). Default `true`. */
	backdrop?: boolean;
	backdropSize?: { width: number; height: number };
	backdropOpacity?: number;
}

/**
 * An overlay container: hidden by default, shown/hidden via `open()`/
 * `close()`. `container` is what you actually put your modal's children into
 * (not `this` directly) so `backdrop` can sit behind it in the same group
 * without fighting for children-list ordering.
 *
 * As with the other widgets, there's no tap-outside-to-close wiring here —
 * that needs the consumer's own hit-testing (check a tap against `backdrop`'s
 * bounds, same pattern as everywhere else) to call `close()`.
 */
export default class Modal extends Block {

	readonly container: Block;
	readonly backdrop: Block | null;

	onClose?: () => void;

	private open_ = false;

	constructor(options?: ModalOptions) {

		const { onClose, backdrop = true, backdropSize, backdropOpacity, ...blockOptions } = options ?? {};

		super( { backgroundOpacity: 0, ...blockOptions } );

		this.onClose = onClose;
		this.visible = false;

		this.backdrop = backdrop ? new Block( {
			width: backdropSize?.width ?? 2000,
			height: backdropSize?.height ?? 2000,
			backgroundOpacity: backdropOpacity ?? 0.6,
			offset: 0,
		} ) : null;

		if ( this.backdrop ) {

			this.backdrop.autoLayout = false;
			this.add( this.backdrop );

		}

		this.container = new Block( { width: 0, height: 0, backgroundOpacity: 0 } );
		this.container.autoLayout = false;
		this.add( this.container );

	}

	get isOpen(): boolean { return this.open_; }

	open(): void {

		this.open_ = true;
		this.visible = true;

	}

	close(): void {

		this.open_ = false;
		this.visible = false;
		this.onClose?.();

	}

}
