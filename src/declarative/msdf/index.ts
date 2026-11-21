import { Color, type Texture } from 'three';

import Block from '../../components/Block.js';
import Text from '../../text/msdf/Text.js';
import { registerUIComponent } from '../registry.js';
import type { UIFontResource, UINode } from '../types.js';

const fonts = new Map<string, UIFontResource>();

/** Preserves literal font names while validating the complete registry shape. */
export function defineMSDFFonts<const T extends Record<string, UIFontResource>>(definitions: T): T {

	return definitions;

}

/** Adds MSDF resources used through `style.fontFamily: 'name'`. */
export function registerMSDFFonts(definitions: Record<string, UIFontResource>): void {

	for ( const [ name, font ] of Object.entries( definitions ) ) fonts.set( name, font );

}

function resolveFont(descriptor: UINode): UIFontResource {

	const requested = descriptor.style?.fontFamily ?? descriptor.font;
	if ( !requested ) throw new TypeError( `Declarative Text "${ descriptor.id ?? '<anonymous>' }" requires style.fontFamily` );
	if ( typeof requested !== 'string' ) return requested;
	const font = fonts.get( requested );
	if ( !font ) throw new Error( `Unknown declarative font "${ requested }"` );
	return font;

}

class DeclarativeMSDFText extends Block {

	private label?: Text;

	constructor(descriptor: UINode) {

		const font = resolveFont( descriptor );
		super( {
			width: 1,
			height: 1,
			backgroundOpacity: 0,
			justifyContent: 'center',
			alignItems: 'center',
		} );
		this.label = new Text( {
			content: descriptor.text ?? '',
			fontFamily: font.family,
			fontTexture: font.texture as unknown as Texture,
			fontSize: 24,
			fontColor: new Color( 0xffffff ),
			fontOpacity: 1,
			fontWeight: 0,
			fontOutlineWidth: 0,
			fontOutlineColor: new Color( 0x000000 ),
			textAlign: 'center',
		} );
		this.add( this.label );

	}

	/**
	 * UIRoot.build() calls this once with the node's computed stacking order
	 * (see its own `zIndex`/`renderOrder` derivation) so every OTHER component
	 * type can honour it via `block.frame.renderOrder`. This wrapper's own
	 * `frame` is an empty, invisible background quad though — the glyph mesh
	 * that's actually drawn lives on `this.label` (a separate Object3D, added
	 * as a child, not `frame`), and TextManager.createText() reads its
	 * `userData.uiRenderOrder` to set that mesh's renderOrder. Without this,
	 * that field was never set, createText() fell back to `renderOrder =
	 * Infinity`, and EVERY piece of declarative text rendered on top of
	 * everything else in the UI regardless of its own zIndex.
	 */
	onUIRenderOrder(order: number): void {

		this.label!.userData.uiRenderOrder = order;

	}

	override set(options: Parameters<Block['set']>[0]): void {

		super.set( options );
		if ( !this.label ) return;
		const textOptions = {
			...( typeof options.content === 'string' ? { content: options.content } : {} ),
			...( options.fontSize !== undefined ? { fontSize: options.fontSize } : {} ),
			...( options.fontColor !== undefined ? { fontColor: options.fontColor } : {} ),
			...( options.fontOpacity !== undefined ? { fontOpacity: options.fontOpacity } : {} ),
			...( options.fontWeight !== undefined ? { fontWeight: options.fontWeight } : {} ),
			...( options.fontOutlineWidth !== undefined ? { fontOutlineWidth: options.fontOutlineWidth } : {} ),
			...( options.fontOutlineColor !== undefined ? { fontOutlineColor: options.fontOutlineColor } : {} ),
			...( options.textAlign !== undefined ? { textAlign: options.textAlign } : {} ),
			...( options.letterSpacing !== undefined ? { letterSpacing: options.letterSpacing } : {} ),
		};
		if ( Object.keys( textOptions ).length ) this.label.set( textOptions );

	}

}

/** Registers named fonts and the MSDF-backed `type: 'Text'` component. */
export function registerMSDFText(definitions?: Record<string, UIFontResource>): void {

	if ( definitions ) registerMSDFFonts( definitions );
	registerUIComponent( 'Text', ( { descriptor } ) => new DeclarativeMSDFText( descriptor ) );

}
