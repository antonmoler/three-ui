import Block from '../components/Block.js';
import type { BlockOptions } from '../components/core/MeshUIComponent.js';

export interface SwitchOptions extends BlockOptions {
	value?: boolean;
	onChange?: (value: boolean) => void;
	/** Knob size as a fraction of the track's own height. Default 0.8. */
	knobSizeFrac?: number;
}

/**
 * A track-and-knob boolean toggle (the classic mobile "on/off" switch shape),
 * built from two nested `Block`s — the track (`this`) and a `knob` child
 * repositioned between the two ends. No easing/animation here on purpose:
 * this library doesn't depend on a tween engine (gsap or otherwise), so the
 * knob just jumps to its new position — animate `knob.position.x` yourself
 * with whatever tweening the consuming app already uses (this codebase's
 * other widgets all do exactly that externally, never inside the library).
 */
export default class Switch extends Block {

	value: boolean;
	onChange?: (value: boolean) => void;

	readonly knob: Block;

	constructor(options?: SwitchOptions) {

		const { value, onChange, knobSizeFrac, ...blockOptions } = options ?? {};

		super( blockOptions );

		this.value = value ?? false;
		this.onChange = onChange;

		const frac = knobSizeFrac ?? 0.8;
		const trackH = ( this.height as number | undefined ) ?? 1;
		const knobSize = trackH * frac;

		this.knob = new Block( { width: knobSize, height: knobSize } );
		this.knob.autoLayout = false;
		this.add( this.knob );

		this.updateKnobPosition();

	}

	toggle(): void {

		this.setValue( !this.value );

	}

	setValue(value: boolean): void {

		if ( value === this.value ) return;

		this.value = value;
		this.updateKnobPosition();
		this.onChange?.( value );

	}

	/** Re-run this after resizing the track (`.set({width, height})`) — the
	 *  knob's own size/position are relative to the track's dimensions at
	 *  construction time and don't auto-follow later resizes. */
	updateKnobPosition(): void {

		const trackW = ( this.width as number | undefined ) ?? 1;
		const knobW = this.knob.width as number | undefined ?? 0;
		const travel = ( trackW - knobW ) / 2;

		this.knob.position.x = this.value ? travel : -travel;

	}

}
