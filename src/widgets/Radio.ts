import Block from '../components/Block.js';
import type { BlockOptions } from '../components/core/MeshUIComponent.js';

export interface RadioOptions extends BlockOptions {
	selected?: boolean;
	onSelect?: (selected: boolean) => void;
	/** Multiplier applied to `backgroundOpacity` while selected. Default 1 (no dimming). */
	selectedOpacityMult?: number;
}

/**
 * A single selectable item. Same "no built-in hit-testing" contract as
 * `Button`/`Checkbox`. Mutual exclusion across a set of radios isn't this
 * class's job — group several with `RadioGroup` below (or roll your own
 * bookkeeping; `Radio` itself has no notion of siblings).
 */
export class Radio extends Block {

	selected: boolean;
	onSelect?: (selected: boolean) => void;

	constructor(options?: RadioOptions) {

		const { selected, onSelect, selectedOpacityMult, ...blockOptions } = options ?? {};

		super( blockOptions );

		this.selected = selected ?? false;
		this.onSelect = onSelect;

		const baseOpacity = this.getBackgroundOpacity();
		const mult = selectedOpacityMult ?? 1;

		this.setupState( { state: 'unselected', attributes: { backgroundOpacity: baseOpacity } } );
		this.setupState( { state: 'selected', attributes: { backgroundOpacity: baseOpacity * mult } } );
		this.setState( this.selected ? 'selected' : 'unselected' );

	}

	setSelected(selected: boolean): void {

		if ( selected === this.selected ) return;

		this.selected = selected;
		this.setState( selected ? 'selected' : 'unselected' );
		this.onSelect?.( selected );

	}

}

/**
 * Mutual-exclusion bookkeeping for a set of `Radio`s — selecting one
 * deselects the rest. Call `pick(radio)` once the consumer has hit-tested a
 * tap against one of `radios`.
 */
export class RadioGroup {

	constructor(readonly radios: Radio[], public onChange?: (picked: Radio) => void) { }

	pick(radio: Radio): void {

		if ( !this.radios.includes( radio ) ) return;

		for ( const r of this.radios ) r.setSelected( r === radio );

		this.onChange?.( radio );

	}

}
