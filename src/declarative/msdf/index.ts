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

/** One run of a Text: its content and its own resolved block options. */
interface ResolvedSpan {
	content: string;
	options: Record<string, unknown>;
}

class DeclarativeMSDFText extends Block {

	/** One glyph run per span; one for plain text. */
	private labels: Text[] = [];
	private readonly font: UIFontResource;
	/** The text options set on the block (forwarded to plain text, kept for going back to it). */
	private readonly own: Record<string, unknown> = {};
	private spans?: ResolvedSpan[];
	private uiOrder?: number;

	constructor(descriptor: UINode) {

		const font = resolveFont( descriptor );
		super( {
			width: 1,
			height: 1,
			backgroundOpacity: 0,
			justifyContent: 'center',
			alignItems: 'center',
		} );
		this.font = font;
		const text = descriptor.text ?? '';
		// Spans arrive resolved from UIRoot (setSpans); till then their text, unstyled.
		this.addLabel( typeof text === 'string' ? text : text.map( span => span.text ).join( '' ) );

	}

	private addLabel(content: string): Text {

		const label = new Text( {
			content,
			fontFamily: this.font.family,
			fontTexture: this.font.texture as unknown as Texture,
			fontSize: 24,
			fontColor: new Color( 0xffffff ),
			fontOpacity: 1,
			fontWeight: 0,
			fontOutlineWidth: 0,
			fontOutlineColor: new Color( 0x000000 ),
			textAlign: 'center',
		} );
		if ( this.uiOrder !== undefined ) label.userData.uiRenderOrder = this.uiOrder;
		this.labels.push( label );
		this.add( label );
		return label;

	}

	/** As many labels as runs: the first ones kept, the rest added or taken away. */
	private labelCount(count: number): void {

		while ( this.labels.length < count ) this.addLabel( '' );
		while ( this.labels.length > count ) this.remove( this.labels.pop()! );

	}

	/**
	 * Runs of text in their own styles, laid out as one (wrapping across them), each its own
	 * glyph run. Called by UIRoot with each span's options resolved over the Text's own.
	 */
	setSpans(spans: ResolvedSpan[]): void {

		this.spans = spans;
		this.labelCount( Math.max( 1, spans.length ) );
		spans.forEach( ( span, index ) => {

			const options: Record<string, unknown> = { content: span.content };
			for ( const key of TEXT_KEYS ) if ( key !== 'content' && span.options[ key ] !== undefined ) options[ key ] = span.options[ key ];
			// The Text's opacity (a fade) over every run.
			if ( this.own.fontOpacity !== undefined ) options.fontOpacity = this.own.fontOpacity;
			this.labels[ index ]!.set( options );

		} );

	}

	/**
	 * UIRoot.build() calls this once with the node's computed stacking order
	 * (see its own `zIndex`/`renderOrder` derivation) so every OTHER component
	 * type can honour it via `block.frame.renderOrder`. This wrapper's own
	 * `frame` is an empty, invisible background quad though — the glyph meshes
	 * that are actually drawn live on its labels (separate Object3Ds, added
	 * as children, not `frame`), and TextManager.createText() reads their
	 * `userData.uiRenderOrder` to set each mesh's renderOrder. Without this,
	 * that field was never set, createText() fell back to `renderOrder =
	 * Infinity`, and EVERY piece of declarative text rendered on top of
	 * everything else in the UI regardless of its own zIndex.
	 */
	onUIRenderOrder(order: number): void {

		this.uiOrder = order;
		for ( const label of this.labels ) label.userData.uiRenderOrder = order;

	}

	override set(options: Parameters<Block['set']>[0]): void {

		super.set( options );
		if ( !this.labels?.length ) return;
		// Forward only text keys; nothing is allocated for layout-only sets.
		let textOptions: Record<string, unknown> | undefined;
		for ( const key of TEXT_KEYS ) {

			const value = options[ key ];
			if ( value === undefined || ( key === 'content' && typeof value !== 'string' ) ) continue;
			( textOptions ??= {} )[ key ] = value;

		}
		if ( !textOptions ) return;
		if ( typeof textOptions.content === 'string' && this.spans ) {

			// Plain text again: one run, in the Text's own style.
			this.spans = undefined;
			this.labelCount( 1 );
			textOptions = { ...this.own, ...textOptions };

		}
		const { content, ...style } = textOptions;
		Object.assign( this.own, style );
		if ( !this.spans ) {

			this.labels[ 0 ]!.set( content === undefined ? style : textOptions );
			return;

		}
		// Spans keep their own styles: only a fade reaches them all.
		if ( style.fontOpacity !== undefined ) for ( const label of this.labels ) label.set( { fontOpacity: style.fontOpacity as number } );

	}

}

/** Registers named fonts and the MSDF-backed `type: 'Text'` component. */
export function registerMSDFText(definitions?: Record<string, UIFontResource>): void {

	if ( definitions ) registerMSDFFonts( definitions );
	registerUIComponent( 'Text', ( { descriptor } ) => new DeclarativeMSDFText( descriptor ) );

}
