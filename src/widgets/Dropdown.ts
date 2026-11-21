import Block from '../components/Block.js';
import Button, { type ButtonOptions } from './Button.js';
import type { BlockOptions } from '../components/core/MeshUIComponent.js';

export interface DropdownOptionDefinition<T> {
	value: T;
	/** Passed straight through to this option's `Button` (label art/text is
	 *  the consumer's job, same as `Tabs`' `TabDefinition.button`). */
	button?: ButtonOptions;
}

export interface DropdownOptions<T> extends BlockOptions {
	options: DropdownOptionDefinition<T>[];
	selectedIndex?: number;
	onChange?: (value: T, index: number) => void;
}

/**
 * A `Button` (the closed/collapsed display) that reveals a real flex-column
 * list of option `Button`s when open. The list is a genuine nested Block
 * child (`list`), positioned directly below `this` — repositioning it as the
 * `Dropdown` itself moves, or clipping/scrolling a long list, is the
 * consumer's job (pair with `ScrollView` if you need that).
 *
 * Same hit-testing contract as every other widget here: this class doesn't
 * listen for taps itself. Call `toggle()` for the closed button, and
 * `select(index)` once you've hit-tested a tap against one of `list`'s
 * option buttons.
 */
export default class Dropdown<T = unknown> extends Block {

	readonly toggleButton: Button;
	readonly list: Block;
	readonly optionButtons: Button[];

	readonly options: DropdownOptionDefinition<T>[];
	selectedIndex: number;
	onChange?: (value: T, index: number) => void;

	private open_ = false;

	constructor(options: DropdownOptions<T>) {

		const { options: optionDefs, selectedIndex, onChange, ...blockOptions } = options;

		super( { width: 0, height: 0, ...blockOptions } );

		this.options = optionDefs;
		this.selectedIndex = selectedIndex ?? 0;
		this.onChange = onChange;

		this.toggleButton = new Button( optionDefs[ this.selectedIndex ]?.button );
		this.toggleButton.onClick = () => this.toggle();
		this.add( this.toggleButton );

		this.list = new Block( { contentDirection: 'column', width: 0, height: 0 } );
		this.list.autoLayout = false;
		this.list.visible = false;
		this.add( this.list );

		this.optionButtons = optionDefs.map( ( def, i ) => {

			const button = new Button( def.button );
			button.onClick = () => this.select( i );
			this.list.add( button );
			return button;

		} );

	}

	get isOpen(): boolean { return this.open_; }

	toggle(): void {

		this.open_ = !this.open_;
		this.list.visible = this.open_;

	}

	select(index: number): void {

		const def = this.options[ index ];
		if ( !def ) return;

		this.selectedIndex = index;
		this.open_ = false;
		this.list.visible = false;
		this.onChange?.( def.value, index );

	}

}
