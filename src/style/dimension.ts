/**
 * A CSS/RN-style dimension: a plain number is design px (scaled by a basis's
 * `s` scale factor), `'NNpx'` is a fixed CSS-pixel value, and `'NN%'` is a
 * fraction of the basis's `w`/`h`.
 * One field, like RN's `width`/`height` — no separate `widthPercent` sibling.
 */
export type Dimension = number | `${number}px` | `${number}%`;

/**
 * Resolve a `Dimension` against a basis: `basisPx` is the 100% reference (a
 * viewport's width/height, or a parent Block's real size), `scale` is the
 * design-px → real-px scale factor applied to the plain-number form.
 */
export function resolveDimension(value: Dimension | undefined, basisPx: number, scale: number): number | undefined {

	if ( value === undefined ) return undefined;
	if ( typeof value === 'string' ) return value.endsWith( 'px' ) ? parseFloat( value ) : basisPx * ( parseFloat( value ) / 100 );
	return value * scale;

}
