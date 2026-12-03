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
	if ( !font ) {

		const known = [ ...fonts.keys() ].map( name => `"${ name }"` ).join( ', ' ) || 'none';
		throw new Error( `Unknown declarative font "${ requested }" (registered: ${ known }). Register it with registerMSDFText({ ${ requested }: ... }) or registerMSDFFonts() before the UI is built.` );

	}
	return font;

}

/** Block options mirrored onto the glyph label. */
const TEXT_KEYS = [
	'content', 'fontSize', 'fontColor', 'fontOpacity', 'fontWeight',
	'fontOutlineWidth', 'fontOutlineExpand', 'fontOutlineColor', 'textAlign', 'letterSpacing',
] as const;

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
		// Forward only text keys; nothing is allocated for layout-only sets.
		let textOptions: Record<string, unknown> | undefined;
		for ( const key of TEXT_KEYS ) {

			const value = options[ key ];
			if ( value === undefined || ( key === 'content' && typeof value !== 'string' ) ) continue;
			( textOptions ??= {} )[ key ] = value;

		}
		if ( textOptions ) this.label.set( textOptions );

	}

}

/** Registers named fonts and the MSDF-backed `type: 'Text'` component. */
export function registerMSDFText(definitions?: Record<string, UIFontResource>): void {

	if ( definitions ) registerMSDFFonts( definitions );
	registerUIComponent( 'Text', ( { descriptor } ) => new DeclarativeMSDFText( descriptor ) );

}
