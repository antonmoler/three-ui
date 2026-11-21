import Block from '../components/Block.js';
import type { BlockOptions } from '../components/core/MeshUIComponent.js';

export interface CheckboxOptions extends BlockOptions {
	checked?: boolean;
	onChange?: (checked: boolean) => void;
	/** Multiplier applied to `backgroundOpacity` while checked. Default 1 (no dimming). */
	checkedOpacityMult?: number;
}

/**
 * A boolean toggle. Same "no built-in hit-testing" contract as `Button` (see
 * its doc comment) — call `toggle()`/`setChecked()` once the consumer has
 * determined a hit. Visual difference between checked/unchecked is a plain
 * `backgroundOpacity` swap via the state system by default; swap in a real
 * checkmark by setting a different `backgroundTexture` per state instead
 * (via `setupState`) if you need one — this scaffold doesn't assume art.
 */
export default class Checkbox extends Block {

	checked: boolean;
	onChange?: (checked: boolean) => void;

	constructor(options?: CheckboxOptions) {

		const { checked, onChange, checkedOpacityMult, ...blockOptions } = options ?? {};

		super( blockOptions );

		this.checked = checked ?? false;
		this.onChange = onChange;

		const baseOpacity = this.getBackgroundOpacity();
		const mult = checkedOpacityMult ?? 1;

		this.setupState( { state: 'unchecked', attributes: { backgroundOpacity: baseOpacity } } );
		this.setupState( { state: 'checked', attributes: { backgroundOpacity: baseOpacity * mult } } );
		this.setState( this.checked ? 'checked' : 'unchecked' );

	}

	toggle(): void {

		this.setChecked( !this.checked );

	}

	setChecked(checked: boolean): void {

		if ( checked === this.checked ) return;

		this.checked = checked;
		this.setState( checked ? 'checked' : 'unchecked' );
		this.onChange?.( checked );

	}

}
