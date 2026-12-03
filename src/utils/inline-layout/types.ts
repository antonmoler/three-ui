/**
 * The shape of one laid-out glyph/inline element, as it flows through
 * Whitespace.ts, TextAlign.ts, InlineManager, TextManager and MSDFText —
 * a single shared type instead of each of those declaring its own
 * slightly-different (and silently incompatible) version.
 */
export interface Glyph {
	glyph?: string;
	width: number;
	height: number;
	offsetX: number;
	offsetY: number;
	kerning?: number;
	xoffset?: number;
	xadvance?: number;
	anchor?: number;
	lineHeight?: number;
	lineBase?: number;
	lineBreak?: 'mandatory' | 'possible';
	/** The font size this glyph's dimensions were computed at (the size the glyph was measured at). */
	fontSize?: number;
	[ key: string ]: unknown;
}

/** A line of glyphs — an array with extra properties stashed directly on it. */
export interface Line extends Array<Glyph> {
	width: number;
	height: number;
	x: number;
	y: number;
	lineHeight: number;
	lineBase: number;
}

/** The array-of-lines returned by `InlineManager.computeLines()` — also has
 *  extra properties stashed directly on the array itself. */
export interface LineList extends Array<Line> {
	height: number;
	width: number;
	interLine: number;
	/** A word too long for a line was cut in two (not at a space or break character). */
	brokeWord?: boolean;
}
