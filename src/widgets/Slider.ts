import Block from '../components/Block.js';
import type { BlockOptions } from '../components/core/MeshUIComponent.js';

export interface SliderOptions extends BlockOptions {
	/** 0..1. Default 0. */
	value?: number;
	onChange?: (value: number) => void;
	/** Knob size as a fraction of the track's own height. Default 1. */
	knobSizeFrac?: number;
}

/**
 * A track-and-knob value slider, 0..1. Like `Switch`, this only owns the
 * *visual* (track + knob position) — dragging isn't wired up here, since
 * this library has no built-in pointer/raycaster system (see `Button`'s doc
 * comment for why). Call `setValue()` from your own drag handler once you've
 * converted a pointer position to a 0..1 fraction (this codebase's own
 * `RotateSlider` widget, outside this library, does exactly that against a
 * `Block`'s `.size`/`.position` today — same pattern applies here).
 */
export default class Slider extends Block {

	value: number;
	onChange?: (value: number) => void;

	readonly knob: Block;

	constructor(options?: SliderOptions) {

		const { value, onChange, knobSizeFrac, ...blockOptions } = options ?? {};

		super( blockOptions );

		this.value = clamp01( value ?? 0 );
		this.onChange = onChange;

		const frac = knobSizeFrac ?? 1;
		const trackH = this.height ?? 1;
		const knobSize = trackH * frac;

		this.knob = new Block( { width: knobSize, height: knobSize } );
		this.knob.autoLayout = false;
		this.add( this.knob );

		this.updateKnobPosition();

	}

	setValue(value: number): void {

		const clamped = clamp01( value );
		if ( clamped === this.value ) return;

		this.value = clamped;
		this.updateKnobPosition();
		this.onChange?.( clamped );

	}

	/** Re-run this after resizing the track — see `Switch.updateKnobPosition()`. */
	updateKnobPosition(): void {

		const trackW = this.width ?? 1;
		const knobW = this.knob.width ?? 0;
		const travel = trackW - knobW;

		this.knob.position.x = -travel / 2 + this.value * travel;

	}

}

function clamp01(v: number): number {

	return Math.min( 1, Math.max( 0, v ) );

}
