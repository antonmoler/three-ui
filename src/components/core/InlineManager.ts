/**

Job: Positioning inline elements according to their dimensions inside this component

Knows: This component dimensions, and its children dimensions

This module is used for Block composition (Object.assign). A Block is responsible
for the positioning of its inline elements. In order for it to know what is the
size of these inline components, parseParams must be called on its children first.

It's worth noting that a Text is not positioned as a whole, but letter per letter,
in order to create a line break when necessary. It's Text that merge the various letters
in its own updateLayout function.

 */
import * as Whitespace from '../../utils/inline-layout/Whitespace';
import * as TextAlign from '../../utils/inline-layout/TextAlign';
import type { Glyph, Line, LineList } from '../../utils/inline-layout/types';
import type { Constructor } from '../../utils/mix';
import type { MeshUIComponentInstance } from './MeshUIComponent';

/** A child in `childrenInlines` — a MeshUIComponent (Text or InlineBlock)
 *  that additionally exposes its own laid-out glyphs and best-fit state. */
export interface InlineChild extends MeshUIComponentInstance {
	inlines?: Glyph[];
	_fitFontSize?: number;
	calculateInlines(fontSize: number): void;
}

/** What InlineManager actually needs from `this` beyond MeshUIComponentInstance
 *  — `getWidth`/`getHeight`/`padding` come from BoxComponent, which (in every
 *  real composition — Block, InlineBlock) is applied *after* InlineManager, so
 *  it can't be expressed via the mixin's own TBase chain (see the `as unknown`
 *  casts below — same cross-mixin pattern already used in MeshUIComponent.ts). */
interface BoxLike {
	getWidth(): number;
	getHeight(): number;
	padding?: number;
}

export interface InlineManagerInstance {
	lines?: LineList;
	computeInlinesPosition(): void;
	calculateBestFit(bestFit: string): void;
	calculateGrowFit(): void;
	calculateShrinkFit(): void;
	calculateAutoFit(): void;
	computeLines(): LineList;
	calculateHeight(fontMultiplier: number): number;
	computeLineWidth(line: Line): number;
}

export default function InlineManager<TBase extends Constructor<MeshUIComponentInstance>>(Base: TBase): TBase & Constructor<InlineManagerInstance> {

	class InlineManagerMixin extends Base {

		declare lines?: LineList;
		declare childrenInlines: InlineChild[];

		/** Compute children .inlines objects position, according to their pre-computed dimensions */
		computeInlinesPosition(): void {

			const box = this as unknown as BoxLike;

			// computed by BoxComponent
			const INNER_WIDTH = box.getWidth() - ( ( box.padding as number ) * 2 || 0 );
			const INNER_HEIGHT = box.getHeight() - ( ( box.padding as number ) * 2 || 0 );

			// got by MeshUIComponent
			const JUSTIFICATION = this.getJustifyContent();
			const ALIGNMENT = this.getTextAlign() as TextAlign.TextAlignValue;

			const INTERLINE = this.getInterLine();

			// Compute lines
			const lines = this.computeLines();
			lines.interLine = INTERLINE;

			/////////////////////////////////////////////////////////////////
			// Position lines according to justifyContent and contentAlign
			/////////////////////////////////////////////////////////////////

			const textHeight = Math.abs( lines.height );

			// Line vertical positioning

			const justificationOffset = ( () => {
				switch ( JUSTIFICATION ) {

					case 'start':
						return ( INNER_HEIGHT / 2 );

					case 'end':
						return textHeight - ( INNER_HEIGHT / 2 );

					case 'center':
						return ( textHeight / 2 );

					default:
						console.warn( `justifyContent: '${ JUSTIFICATION }' is not valid` );
						return 0;

				}
			} )();


			//

			lines.forEach( ( line ) => {

				line.y += justificationOffset;

				line.forEach( ( inline ) => {

					inline.offsetY += justificationOffset;

				} );

			} );

			// Horizontal positioning
			TextAlign.textAlign( lines, ALIGNMENT, INNER_WIDTH );


			// Make lines accessible to provide helpful informations
			this.lines = lines;

		}


		calculateBestFit(bestFit: string): void {

			if ( this.childrenInlines.length === 0 ) return;

			switch ( bestFit ) {
				case 'grow':
					this.calculateGrowFit();
					break;
				case 'shrink':
					this.calculateShrinkFit();
					break;
				case 'auto':
					this.calculateAutoFit();
					break;
			}

		}

		calculateGrowFit(): void {

			const box = this as unknown as BoxLike;
			const INNER_HEIGHT = box.getHeight() - ( ( box.padding as number ) * 2 || 0 );

			//Iterative method to find a fontSize of text children that text will fit into container
			let iterations = 1;
			const heightTolerance = 0.075;
			const firstText = this.childrenInlines.find( inlineComponent => inlineComponent.isText )!;

			let minFontMultiplier = 1;
			let maxFontMultiplier = 2;
			let fontMultiplier = firstText._fitFontSize ? firstText._fitFontSize / firstText.getFontSize() : 1;
			let textHeight;

			do {

				textHeight = this.calculateHeight( fontMultiplier );

				if ( textHeight > INNER_HEIGHT ) {

					if ( fontMultiplier <= minFontMultiplier ) { // can't shrink text

						this.childrenInlines.forEach( inlineComponent => {

							if ( inlineComponent.isInlineBlock ) return;

							// ensure fontSize does not shrink
							inlineComponent._fitFontSize = inlineComponent.getFontSize();

						} );

						break;

					}

					maxFontMultiplier = fontMultiplier;
					fontMultiplier -= ( maxFontMultiplier - minFontMultiplier ) / 2;

				} else {

					if ( Math.abs( INNER_HEIGHT - textHeight ) < heightTolerance ) break;

					if ( Math.abs( fontMultiplier - maxFontMultiplier ) < 5e-10 ) maxFontMultiplier *= 2;

					minFontMultiplier = fontMultiplier;
					fontMultiplier += ( maxFontMultiplier - minFontMultiplier ) / 2;

				}

			} while ( ++iterations <= 10 );

		}

		calculateShrinkFit(): void {

			const box = this as unknown as BoxLike;
			const INNER_HEIGHT = box.getHeight() - ( ( box.padding as number ) * 2 || 0 );

			// Iterative method to find a fontSize of text children that text will fit into container
			let iterations = 1;
			const heightTolerance = 0.075;
			const firstText = this.childrenInlines.find( inlineComponent => inlineComponent.isText )!;

			let minFontMultiplier = 0;
			let maxFontMultiplier = 1;
			let fontMultiplier = firstText._fitFontSize ? firstText._fitFontSize / firstText.getFontSize() : 1;
			let textHeight;

			do {

				textHeight = this.calculateHeight( fontMultiplier );

				if ( textHeight > INNER_HEIGHT ) {

					maxFontMultiplier = fontMultiplier;
					fontMultiplier -= ( maxFontMultiplier - minFontMultiplier ) / 2;

				} else {

					if ( fontMultiplier >= maxFontMultiplier ) { // can't grow text

						this.childrenInlines.forEach( inlineComponent => {

							if ( inlineComponent.isInlineBlock ) return;

							// ensure fontSize does not grow
							inlineComponent._fitFontSize = inlineComponent.getFontSize();

						} );

						break;

					}

					if ( Math.abs( INNER_HEIGHT - textHeight ) < heightTolerance ) break;

					minFontMultiplier = fontMultiplier;
					fontMultiplier += ( maxFontMultiplier - minFontMultiplier ) / 2;

				}

			} while ( ++iterations <= 10 );
		}

		calculateAutoFit(): void {

			const box = this as unknown as BoxLike;
			const INNER_HEIGHT = box.getHeight() - ( ( box.padding as number ) * 2 || 0 );

			//Iterative method to find a fontSize of text children that text will fit into container
			let iterations = 1;
			const heightTolerance = 0.075;
			const firstText = this.childrenInlines.find( inlineComponent => inlineComponent.isText )!;

			let minFontMultiplier = 0;
			let maxFontMultiplier = 2;
			let fontMultiplier = firstText._fitFontSize ? firstText._fitFontSize / firstText.getFontSize() : 1;
			let textHeight;

			do {

				textHeight = this.calculateHeight( fontMultiplier );

				if ( textHeight > INNER_HEIGHT ) {

					maxFontMultiplier = fontMultiplier;
					fontMultiplier -= ( maxFontMultiplier - minFontMultiplier ) / 2;

				} else {

					if ( Math.abs( INNER_HEIGHT - textHeight ) < heightTolerance ) break;

					if ( Math.abs( fontMultiplier - maxFontMultiplier ) < 5e-10 ) maxFontMultiplier *= 2;

					minFontMultiplier = fontMultiplier;
					fontMultiplier += ( maxFontMultiplier - minFontMultiplier ) / 2;

				}

			} while ( ++iterations <= 10 );
		}

		/**
		 * computes lines based on children's inlines array.
		 * @private
		 */
		computeLines(): LineList {

			const box = this as unknown as BoxLike;

			// computed by BoxComponent
			const INNER_WIDTH = box.getWidth() - ( ( box.padding as number ) * 2 || 0 );

			// Will stock the characters of each line, so that we can
			// correct lines position before to merge
			const lines = [ [] ] as unknown as LineList;
			lines.height = 0;

			const INTERLINE = this.getInterLine();

			this.childrenInlines.reduce( ( lastInlineOffset: number, inlineComponent ): number => {

				// Abort condition

				if ( !inlineComponent.inlines ) return lastInlineOffset;

				//////////////////////////////////////////////////////////////
				// Compute offset of each children according to its dimensions
				//////////////////////////////////////////////////////////////

				const FONTSIZE = inlineComponent._fitFontSize || inlineComponent.getFontSize();
				const LETTERSPACING = inlineComponent.isText ? inlineComponent.getLetterSpacing() * FONTSIZE : 0;
				const WHITESPACE = inlineComponent.getWhiteSpace() as Whitespace.WhitespaceValue;
				const BREAKON = inlineComponent.getBreakOn();

				const whiteSpaceOptions: Whitespace.BreakOptions = {
					WHITESPACE,
					LETTERSPACING,
					BREAKON,
					INNER_WIDTH
				};

				const currentInlineInfo = inlineComponent.inlines.reduce( ( innerLastOffset: number, inline, i, inlines ): number => {

					const kerning = inline.kerning ? inline.kerning : 0;
					const xoffset = inline.xoffset ? inline.xoffset : 0;
					const xadvance = inline.xadvance ? inline.xadvance : inline.width;

					// Line break
					const shouldBreak = Whitespace.shouldBreak( inlines, i, innerLastOffset, whiteSpaceOptions );

					if ( shouldBreak ) {

						lines.push( [ inline ] as unknown as Line );

						inline.offsetX = xoffset;

						// restart the lastInlineOffset as zero.
						if ( inline.width === 0 ) return 0;

						// compute lastInlineOffset normally
						// except for kerning which won't apply
						// as there is visually no lefthanded glyph to kern with
						return xadvance + LETTERSPACING;

					}

					lines[ lines.length - 1 ]!.push( inline );

					inline.offsetX = innerLastOffset + xoffset + kerning;

					return innerLastOffset + xadvance + kerning + LETTERSPACING;

				}, lastInlineOffset );

				//

				return currentInlineInfo;

			}, 0 );

			// Compute lines dimensions

			let width = 0, height = 0, lineOffsetY = -INTERLINE / 2;
			lines.forEach( ( line ) => {

				//

				line.lineHeight = line.reduce( ( lineH: number, inline ) => {

					const charHeight = inline.lineHeight !== undefined ? inline.lineHeight : inline.height;

					return Math.max( lineH, charHeight );

				}, 0 );

				//

				line.lineBase = line.reduce( ( lineBase: number, inline ) => {

					const newLineBase = inline.lineBase !== undefined ? inline.lineBase : inline.height;

					return Math.max( lineBase, newLineBase );

				}, 0 );

				//

				line.width = 0;
				line.height = line.lineHeight;
				const lineHasInlines = line[ 0 ];

				if ( lineHasInlines ) {

					// starts by processing whitespace, it will return a collapsed left offset
					const WHITESPACE = this.getWhiteSpace() as Whitespace.WhitespaceValue;
					const whiteSpaceOffset = Whitespace.collapseWhitespaceOnInlines( line, WHITESPACE );

					// apply the collapsed left offset to ensure the starting offset is 0
					line.forEach( ( inline ) => {

						inline.offsetX -= whiteSpaceOffset;

					} );

					// compute its width: length from firstInline:LEFT to lastInline:RIGHT
					line.width = this.computeLineWidth( line );
					if ( line.width > width ) {
						width = line.width;
					}

					line.forEach( ( inline ) => {

						inline.offsetY = ( lineOffsetY - inline.height ) - ( inline.anchor ?? 0 );

						if ( ( inline.lineHeight ?? 0 ) < line.lineHeight ) {
							inline.offsetY -= line.lineBase - ( inline.lineBase ?? 0 );
						}

					} );

					line.y = lineOffsetY;
					// line.x will be set by textAlign

					height += ( line.lineHeight + INTERLINE );

					lineOffsetY = lineOffsetY - ( line.lineHeight + INTERLINE );

				}

			} );

			lines.height = height;
			lines.width = width;


			return lines;
		}

		calculateHeight(fontMultiplier: number): number {

			this.childrenInlines.forEach( inlineComponent => {

				if ( inlineComponent.isInlineBlock ) return;

				// Set font size and recalculate dimensions
				inlineComponent._fitFontSize = inlineComponent.getFontSize() * fontMultiplier;
				inlineComponent.calculateInlines( inlineComponent._fitFontSize );

			} );

			const lines = this.computeLines();
			return Math.abs( lines.height );
		}

		/**
		 * Compute the width of a line
		 */
		computeLineWidth(line: Line): number {

			// only by the length of its extremities
			const firstInline = line[ 0 ]!;

			const lastInline = line[ line.length - 1 ]!;

			// Right + Left ( left is negative )
			return ( lastInline.offsetX + lastInline.width ) + firstInline.offsetX;

		}

	}

	return InlineManagerMixin as unknown as TBase & Constructor<InlineManagerInstance>;

}
