import Block from '../components/Block.js';
import Button, { type ButtonOptions } from './Button.js';
import type { BlockOptions } from '../components/core/MeshUIComponent.js';

export interface TabDefinition {
	/** Passed straight through to the tab's `Button` (label art/text is the
	 *  consumer's job — e.g. a `backgroundTexture`, or your own child Text). */
	button?: ButtonOptions;
	/** The container shown while this tab is active. Left empty and undecorated
	 *  on purpose — put whatever you want inside it. */
	container?: Block;
}

export interface TabsOptions extends BlockOptions {
	tabs: TabDefinition[];
	activeIndex?: number;
	onChange?: (index: number) => void;
}

/**
 * A real flex row of tab `Button`s (genuine `contentDirection:'row'`, not a
 * fake layout) above a single container area that swaps its visible child by
 * `visible` toggling as the active tab changes. Tapping a tab header still
 * needs the consumer's own hit-testing to call `setActiveIndex()` — same
 * contract as `Button` on its own.
 */
export default class Tabs extends Block {

	readonly header: Block;
	readonly container: Block;
	readonly buttons: Button[];
	readonly pages: Block[];

	activeIndex: number;
	onChange?: (index: number) => void;

	constructor(options: TabsOptions) {

		const { tabs, activeIndex, onChange, ...blockOptions } = options;

		super( blockOptions );

		this.onChange = onChange;

		this.header = new Block( { contentDirection: 'row', justifyContent: 'center', alignItems: 'center', width: 0, height: 0 } );
		this.add( this.header );

		this.container = new Block( { width: 0, height: 0, backgroundOpacity: 0 } );
		this.add( this.container );

		this.buttons = tabs.map( ( tab, i ) => {

			const button = new Button( tab.button );
			button.onClick = () => this.setActiveIndex( i );
			this.header.add( button );
			return button;

		} );

		this.pages = tabs.map( ( tab ) => {

			const page = tab.container ?? new Block( { width: 0, height: 0, backgroundOpacity: 0 } );
			this.container.add( page );
			return page;

		} );

		this.activeIndex = activeIndex ?? 0;
		this.applyActiveIndex();

	}

	setActiveIndex(index: number): void {

		if ( index === this.activeIndex || !this.pages[ index ] ) return;

		this.activeIndex = index;
		this.applyActiveIndex();
		this.onChange?.( index );

	}

	private applyActiveIndex(): void {

		this.pages.forEach( ( page, i ) => { page.visible = i === this.activeIndex; } );

	}

}
