import Block from '../components/Block.js';
import type { BlockOptions } from '../components/core/MeshUIComponent.js';

export interface ButtonOptions extends BlockOptions {
	onClick?: () => void;
	/** Optional, explicit opacity multiplier while pressed. No visual change is applied by default. */
	pressedOpacityMult?: number;
}

/**
 * A pressable widget. This library has no built-in raycaster/event system
 * (three-mesh-ui never did, and this fork keeps that — see the migration
 * notes: hit-testing here is always done by the consumer against a Block's
 * `.position`/`.size`, same as every other widget). So `Button` doesn't
 * listen for pointer events itself; it exposes `press()`/`release()` for the
 * consumer to call once *it* has determined a hit, and uses the library's
 * real state system (`setupState`/`setState`) to swap visuals.
 */
export default class Button extends Block {

	onClick?: () => void;

	private readonly hasPressedOpacity: boolean;

	constructor(options?: ButtonOptions) {

		const { onClick, pressedOpacityMult, ...blockOptions } = options ?? {};

		super( blockOptions );

		this.onClick = onClick;
		this.hasPressedOpacity = pressedOpacityMult !== undefined;
		if ( this.hasPressedOpacity ) {

			const idleOpacity = this.getBackgroundOpacity();
			this.setupState( { state: 'idle', attributes: { backgroundOpacity: idleOpacity } } );
			this.setupState( { state: 'pressed', attributes: { backgroundOpacity: idleOpacity * pressedOpacityMult! } } );
			this.setState( 'idle' );

		}

	}

	/** Call once the consumer has hit-tested a tap against this button. Fires `onClick`. */
	press(): void {

		if ( this.hasPressedOpacity ) this.setState( 'pressed' );
		this.onClick?.();

	}

	/** Call on pointer-up/pointer-leave to restore the idle visual. */
	release(): void {

		if ( this.hasPressedOpacity ) this.setState( 'idle' );

	}

}
