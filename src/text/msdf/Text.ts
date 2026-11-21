import { Object3D, type Mesh } from 'three';

import InlineComponent, { type InlineComponentInstance } from '../../components/core/InlineComponent.js';
import MeshUIComponent, { type MeshUIComponentInstance, type MeshUIOptions } from '../../components/core/MeshUIComponent.js';
import FontLibrary from '../../components/core/FontLibrary.js';
import TextManager, { type TextManagerInstance } from '../../components/core/TextManager.js';
import MaterialManager, { type MaterialManagerInstance } from '../../components/core/MaterialManager.js';

import deepDelete from '../../utils/deepDelete.js';
import { mix } from '../../utils/mix.js';
import * as Whitespace from '../../utils/inline-layout/Whitespace';
import type { Constructor } from '../../utils/mix';
import type { Glyph } from '../../utils/inline-layout/types';
import type { FontJSON } from '../../components/core/font-types';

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

		deepDelete( this );

		if ( this.inlines ) {

			// happening in TextManager
			this.textContent = this.createText();

			this.updateTextMaterial();

			this.add( this.textContent );

		}

		this.position.z = this.getOffset();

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

				if ( breakChars.includes( glyph ) || glyph.match( /\s/g ) ) lineBreak = 'possible';

			}


			if ( glyph.match( new RegExp( String.fromCharCode( 10 ), 'g' ) ) ) {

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
