import Block from '../components/Block.js';
import Text from '../text/msdf/Text.js';
import type { BlockOptions, MeshUIOptions } from '../components/core/MeshUIComponent.js';

export interface InputOptions extends BlockOptions {
	value?: string;
	placeholder?: string;
	onChange?: (value: string) => void;
	/** Options forwarded to the internal `Text` label (font, fontSize, fontColor, ...). */
	textOptions?: MeshUIOptions;
}

/**
 * A single-line text field display. This is the least "finished" scaffold in
 * the kit: it renders `value` (or `placeholder` when empty) via the MSDF
 * `Text` backend, and exposes `setValue()`/`onChange` — but it does NOT
 * capture keystrokes itself. There's no DOM focus concept in a WebGL scene,
 * so real text entry needs a consumer-managed DOM/native input bridge that
 * forwards its value to `setValue()`. It is intentionally host-controlled
 * because mobile playables and desktop applications expose different input
 * facilities.
 */
export default class Input extends Block {

	value: string;
	placeholder: string;
	onChange?: (value: string) => void;

	readonly label: Text;

	constructor(options?: InputOptions) {

		const { value, placeholder, onChange, textOptions, ...blockOptions } = options ?? {};

		super( { contentDirection: 'row', alignItems: 'center', ...blockOptions } );

		this.value = value ?? '';
		this.placeholder = placeholder ?? '';
		this.onChange = onChange;

		this.label = new Text( { content: this.displayContent(), ...textOptions } );
		this.add( this.label );

	}

	setValue(value: string): void {

		if ( value === this.value ) return;

		this.value = value;
		this.label.set( { content: this.displayContent() } );
		this.onChange?.( value );

	}

	private displayContent(): string {

		return this.value.length > 0 ? this.value : this.placeholder;

	}

}
