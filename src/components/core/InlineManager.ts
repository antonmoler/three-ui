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
import { contentShift, paddingAcross, type Edged } from '../../utils/block-layout/Edges';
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
interface BoxLike extends Edged {
	getWidth(): number;
	getHeight(): number;
}

/** What `textBoxEdge: 'cap'` reads of an MSDF font. */
interface CapFont {
	info: { size: number };
	common: { lineHeight: number };
	chars: { char: string; yoffset: number; height: number }[];
}

export interface InlineManagerInstance {
	lines?: LineList;
	computeInlinesPosition(): void;
	textBoxTrim(justification: string, lines: LineList): number;
	calculateBestFit(bestFit: string): void;
	calculateGrowFit(): void;
	calculateShrinkFit(): void;
	calculateAutoFit(): void;
	_fitText(minFontMultiplier: number, maxFontMultiplier: number, extensible: boolean): void;
	computeLines(innerWidth?: number): LineList;
	measureInlines(maxWidth?: number): { width: number; height: number };
	calculateHeight(fontMultiplier: number): number;
	computeLineWidth(line: Line): number;
}

export default function InlineManager<TBase extends Constructor<MeshUIComponentInstance>>(Base: TBase): TBase & Constructor<InlineManagerInstance> {

	class InlineManagerMixin extends Base {

		declare lines?: LineList;
		declare childrenInlines: InlineChild[];
		/** Whether calculateHeight's last layout cut a word in two. */
		lastBrokeWord?: boolean;

		/** Compute children .inlines objects position, according to their pre-computed dimensions */
		computeInlinesPosition(): void {

			const box = this as unknown as BoxLike;

			// computed by BoxComponent
			const INNER_WIDTH = box.getWidth() - paddingAcross( box, 'width' );
			const INNER_HEIGHT = box.getHeight() - paddingAcross( box, 'height' );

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

			// Trimmed to its capitals, and moved for uneven padding: the content box's middle is off the block's own.
			const trim = this.textBoxTrim( JUSTIFICATION, lines );
			const shift = contentShift( box );
			if ( trim !== 0 || shift.x !== 0 || shift.y !== 0 ) {

				lines.forEach( ( line ) => {

					line.x += shift.x;
					line.y += shift.y + trim;
					line.forEach( ( inline ) => {

						inline.offsetX += shift.x;
						inline.offsetY += shift.y + trim;

					} );

				} );

			}


			// Make lines accessible to provide helpful informations
			this.lines = lines;

		}


		/**
		 * With `textBoxEdge: 'cap'`, how far up its lines go so that its capitals, not its line
		 * boxes, sit where `justifyContent` puts the text: their middle in the middle, their tops
		 * at the top, its last baseline at the bottom. Read from the first text's font ('H').
		 */
		textBoxTrim(justification: string, lines: LineList): number {

			if ( ( this as { textBoxEdge?: string } ).textBoxEdge !== 'cap' || !lines.length ) return 0;
			const text = this.childrenInlines.find( inline => inline.isText );
			const font = text?.getFontFamily() as CapFont | string | null | undefined;
			if ( !font || typeof font !== 'object' || !font.chars || !font.common || !font.info ) return 0;
			const cap = font.chars.find( glyph => glyph.char === 'H' ) ?? font.chars.find( glyph => /[A-Z0-9]/.test( glyph.char ) );
			if ( !cap ) return 0;
			const scale = ( text!._fitFontSize || text!.getFontSize() ) / font.info.size;
			// From the top of a line: where the capitals start, and how far below their baseline it ends.
			const above = cap.yoffset * scale;
			const below = ( font.common.lineHeight - cap.yoffset - cap.height ) * scale;
			const interLine = this.getInterLine() / 2;
			switch ( justification ) {

				case 'start': return above + interLine;
				case 'end': return -( below + interLine );
				default: return ( above - below ) / 2;

			}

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

			this._fitText( 1, 2, true );

		}

		calculateShrinkFit(): void {

			this._fitText( 0, 1, false );

		}

		calculateAutoFit(): void {

			this._fitText( 0, 2, true );

		}

		/**
		 * Binary search of the font size multiplier that makes the texts fill the inner
		 * height, between minFontMultiplier (grow: the set size is the floor) and
		 * maxFontMultiplier (shrink: the set size is the ceiling; grow/auto: doubled while
		 * the text still fits at it). Ends on the largest size found that fits.
		 * @private
		 */
		_fitText(minFontMultiplier: number, maxFontMultiplier: number, extensible: boolean): void {

			const box = this as unknown as BoxLike;
			const INNER_HEIGHT = box.getHeight() - paddingAcross( box, 'height' );

			// relative: the UI's units can be meters or pixels
			const heightTolerance = INNER_HEIGHT * 0.005;
			const floor = minFontMultiplier;
			const firstText = this.childrenInlines.find( inlineComponent => inlineComponent.isText )!;

			let fontMultiplier = firstText._fitFontSize ? firstText._fitFontSize / firstText.getFontSize() : 1;
			let bestFit = -1;
			let lastFits = false;

			for ( let iterations = 1; iterations <= 10; iterations++ ) {

				const textHeight = this.calculateHeight( fontMultiplier );
				// A word cut in two to fit does not fit: smaller still, till it is whole on a line.
				lastFits = textHeight <= INNER_HEIGHT && !this.lastBrokeWord;

				if ( !lastFits ) {

					if ( fontMultiplier <= floor ) { // can't shrink text

						this.calculateHeight( 1 );
						return;

					}

					maxFontMultiplier = fontMultiplier;
					fontMultiplier -= ( maxFontMultiplier - minFontMultiplier ) / 2;

				} else {

					bestFit = Math.max( bestFit, fontMultiplier );

					if ( !extensible && fontMultiplier >= maxFontMultiplier ) { // can't grow text

						this.calculateHeight( 1 );
						return;

					}

					if ( INNER_HEIGHT - textHeight < heightTolerance ) return;

					if ( extensible && Math.abs( fontMultiplier - maxFontMultiplier ) < 5e-10 ) maxFontMultiplier *= 2;

					minFontMultiplier = fontMultiplier;
					fontMultiplier += ( maxFontMultiplier - minFontMultiplier ) / 2;

				}

			}

			// out of iterations on a size that overflows: back to the largest one that fit
			if ( !lastFits && bestFit >= 0 ) this.calculateHeight( bestFit );

		}

		/**
		 * computes lines based on children's inlines array.
		 * @private
		 */
		computeLines(innerWidth?: number): LineList {

			const box = this as unknown as BoxLike;

			// computed by BoxComponent, unless asked for another width (measureInlines)
			const INNER_WIDTH = innerWidth ?? box.getWidth() - paddingAcross( box, 'width' );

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

						// Not at a break: the glyph before it is not one, nor is this a forced one.
						const before = inlines[ i - 1 ];
						if ( before && !before.lineBreak && !inline.lineBreak ) lines.brokeWord = true;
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

		/**
		 * The room its inline children take, padding left out: the longest line's width and the
		 * lines' height, broken no wider than `maxWidth` (Infinity: only at forced breaks). At their
		 * own font size (or the one best fit gave them); nothing is placed or rebuilt.
		 */
		measureInlines(maxWidth: number = Infinity): { width: number; height: number } {

			for ( const inline of this.childrenInlines ) {

				if ( !inline.isInlineBlock ) inline.calculateInlines( inline._fitFontSize || inline.getFontSize() );

			}
			const lines = this.computeLines( maxWidth );
			return { width: lines.width, height: Math.abs( lines.height ) };

		}

		calculateHeight(fontMultiplier: number): number {

			this.childrenInlines.forEach( inlineComponent => {

				if ( inlineComponent.isInlineBlock ) return;

				// Set font size and recalculate dimensions
				inlineComponent._fitFontSize = inlineComponent.getFontSize() * fontMultiplier;
				inlineComponent.calculateInlines( inlineComponent._fitFontSize );

			} );

			const lines = this.computeLines();
			this.lastBrokeWord = lines.brokeWord === true;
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
