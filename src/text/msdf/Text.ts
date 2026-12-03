import { Object3D, type Mesh, type Texture } from 'three';

import InlineComponent, { type InlineComponentInstance } from '../../components/core/InlineComponent.js';
import MeshUIComponent, { type MeshUIComponentInstance, type MeshUIOptions } from '../../components/core/MeshUIComponent.js';
import FontLibrary from '../../components/core/FontLibrary.js';
import TextManager, { type TextManagerInstance } from '../../components/core/TextManager.js';
import MaterialManager, { type MaterialManagerInstance } from '../../components/core/MaterialManager.js';

import { mix } from '../../utils/mix.js';
import * as Whitespace from '../../utils/inline-layout/Whitespace';
import type { Constructor } from '../../utils/mix';
import type { Glyph } from '../../utils/inline-layout/types';
import type { FontJSON } from '../../components/core/font-types';

const WHITESPACE = /\s/;
const NEWLINE = String.fromCharCode( 10 );

/** See Block.ts for why this is a direct cast instead of relying on `mix()`'s
 *  own generic overload inference. */
const TextBase = ( mix.withBase( Object3D ) as unknown as ( ...mixins: unknown[] ) => unknown )(
	InlineComponent,
	TextManager,
	MaterialManager,
	MeshUIComponent
) as unknown as Constructor<Object3D & MeshUIComponentInstance & InlineComponentInstance & TextManagerInstance & MaterialManagerInstance>;

/**

Job:
- computing its own size according to user measurements or content measurement
- creating 'inlines' objects with info, so that the parent component can organise them in lines

Knows:
- Its text content (string)
- Font attributes ('font', 'fontSize'.. etc..)
- Parent block

 */
export default class Text extends TextBase {

	override isInline = true as const;
	override isText = true;

	textContent?: Mesh;

	// Same reasoning as Block's `_fitFontSize` — only InlineManager
	// (on the parent Block) reads/writes it, not this class itself.
	declare _fitFontSize?: number;

	constructor(options?: MeshUIOptions) {

		super( options );

		this.isText = true;

		this.set( options ?? {} );

	}

	///////////
	// UPDATES
	///////////


	/**
	 * Here we compute each glyph dimension, and we store it in this
	 * component's inlines parameter. This way the parent Block will
	 * compute each glyph position on updateLayout.
	 */
	parseParams(): void {

		this.calculateInlines( this._fitFontSize || this.getFontSize() );

	}

	/**
	 * Create text content
	 *
	 * At this point, text.inlines should have been modified by the parent
	 * component, to add xOffset and yOffset properties to each inlines.
	 * This way, TextContent knows were to position each character.
	 */
	updateLayout(): void {

		const texture = this.getFontTexture() as Texture & { isDefault?: boolean };

		// No mesh until the atlas is there: sampling the blank default texture
		// draws every glyph as a solid box. _updateFontTexture relays it out.
		if ( !this.inlines || texture.isDefault ) {

			this._removeTextContent();

		} else if ( !this.textContent || this._glyphsMoved( this.inlines ) ) {

			this._removeTextContent();

			// happening in TextManager
			this.textContent = this.createText();

			this.updateTextMaterial();

			this.add( this.textContent );

		}

		this.position.z = this.getOffset();

	}

	/** Glyph layout the current mesh was built from: its inlines, and their offsets and sizes. */
	private _builtInlines?: Glyph[];
	private _builtLayout?: Float64Array;

	/** Whether the glyphs differ from the ones the mesh was built from (and remember these). */
	private _glyphsMoved(inlines: Glyph[]): boolean {

		const length = inlines.length * 4;
		let layout = this._builtLayout;
		let moved = this._builtInlines !== inlines;
		if ( !layout || layout.length !== length ) {

			layout = this._builtLayout = new Float64Array( length );
			moved = true;

		}
		for ( let i = 0, j = 0; i < inlines.length; i++, j += 4 ) {

			const inline = inlines[ i ]!;
			if ( layout[ j ] !== inline.offsetX || layout[ j + 1 ] !== inline.offsetY || layout[ j + 2 ] !== inline.width || layout[ j + 3 ] !== inline.height ) {

				moved = true;
				layout[ j ] = inline.offsetX;
				layout[ j + 1 ] = inline.offsetY;
				layout[ j + 2 ] = inline.width;
				layout[ j + 3 ] = inline.height;

			}

		}
		this._builtInlines = inlines;
		return moved;

	}

	/** Drop the glyph mesh and its geometry — not its material: that's this component's own font material, reused. */
	private _removeTextContent(): void {

		const mesh = this.textContent;
		if ( !mesh ) return;
		this.remove( mesh );
		mesh.geometry.dispose();
		this.textContent = undefined;
		this._builtInlines = undefined;

	}

	updateInner(): void {

		this.position.z = this.getOffset();

		if ( this.textContent ) this.updateTextMaterial();

	}

	calculateInlines(fontSize: number): void {

		const content = ( this as unknown as { content?: string } ).content;
		const font = this.getFontFamily();
		const breakChars = this.getBreakOn();
		const textType = this.getTextType();
		const whiteSpace = this.getWhiteSpace() as Whitespace.WhitespaceValue;

		// Abort condition

		if ( !font || typeof font === 'string' ) {

			if ( !FontLibrary.getFontOf( this as unknown as Parameters<typeof FontLibrary.getFontOf>[ 0 ] ) ) console.warn( 'no font was found' );
			return;

		}

		if ( !content ) {

			this.inlines = null as unknown as Glyph[];
			return;

		}

		if ( !textType ) {

			console.error( 'You must provide a \'textType\' attribute so three-mesh-ui knows how to render your text.\n See https://github.com/felixmariotto/three-mesh-ui/wiki/Using-a-custom-text-type' );
			return;

		}

		// collapse whitespace for white-space normal
		const whitespaceProcessedContent = Whitespace.collapseWhitespaceOnString( content, whiteSpace );
		const chars = Array.from( whitespaceProcessedContent );


		// Compute glyphs sizes

		const lineHeight = font.common.lineHeight * ( fontSize / font.info.size );
		const lineBase = font.common.base * ( fontSize / font.info.size );

		const glyphInfos: Glyph[] = chars.map( ( glyph ): Glyph => {

			// Get height, width, and anchor point of this glyph
			const dimensions = this.getGlyphDimensions( {
				textType,
				glyph,
				font: font as FontJSON,
				fontSize
			} )!;

			//

			let lineBreak: 'mandatory' | 'possible' | undefined;

			if ( whiteSpace !== Whitespace.NOWRAP ) {

				if ( breakChars.includes( glyph ) || WHITESPACE.test( glyph ) ) lineBreak = 'possible';

			}


			if ( glyph === NEWLINE ) {

				lineBreak = Whitespace.newlineBreakability( whiteSpace );

			}

			//

			return {
				height: dimensions.height,
				width: dimensions.width,
				anchor: dimensions.anchor,
				xadvance: dimensions.xadvance,
				xoffset: dimensions.xoffset,
				lineBreak,
				glyph,
				fontSize,
				lineHeight,
				lineBase,
				offsetX: 0,
				offsetY: 0,
			};

		} );

		// apply kerning
		if ( this.getFontKerning() !== 'none' ) {

			// First character won't be kerned with its void lefthanded peer
			for ( let i = 1; i < glyphInfos.length; i++ ) {

				const glyphInfo = glyphInfos[ i ]!;
				const glyphPair = glyphInfos[ i - 1 ]!.glyph! + glyphInfos[ i ]!.glyph!;

				// retrieve the kerning from the font
				const kerning = this.getGlyphPairKerning( textType, font as FontJSON, glyphPair! )!;

				// compute the final kerning value according to requested fontSize
				glyphInfo[ 'kerning' ] = kerning * ( fontSize / font.info.size );

			}
		}


		// Update 'inlines' property, so that the parent can compute each glyph position

		this.inlines = glyphInfos;
	}

}
