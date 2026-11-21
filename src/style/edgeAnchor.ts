/**
 * Screen/viewport-edge anchors for a centre-origin pixel space (the common
 * setup for a flat UI overlay rendered through an orthographic camera — `Block`
 * itself has no `position: absolute` or edge-anchoring concept at all, so an
 * app wanting one needs this kind of pure edge math). All functions are pure:
 * nothing here reads global state, everything comes from `basis`.
 */
export interface EdgeBasis {
	/** The reference frame's full height, in the same real-px units as the
	 *  Block sizes being anchored (e.g. a viewport's height in CSS px). */
	h: number;
	/** Design-px → real-px scale factor for the plain-number `heightPx`/
	 *  `marginPx` arguments below. Not used by the `*Real` variants, which
	 *  take an already-resolved real height/margin instead. */
	s: number;
}

/** Y for an element of `heightPx` (design px, scaled by `basis.s`) sitting
 *  `marginPx` (design px) above the bottom edge of `basis`. */
export function anchorBottom(heightPx: number, marginPx: number, basis: EdgeBasis): number {

	return -basis.h / 2 + ( heightPx * basis.s ) / 2 + marginPx * basis.s;

}

/** Y for an element of `heightPx` (design px, scaled by `basis.s`) sitting
 *  `marginPx` (design px) below the top edge of `basis`. */
export function anchorTop(heightPx: number, marginPx: number, basis: EdgeBasis): number {

	return basis.h / 2 - ( heightPx * basis.s ) / 2 - marginPx * basis.s;

}

/** Y for an element of `heightPx` (design px), fully offscreen below the
 *  bottom edge (`extraPx` past its own edge) — the "hidden" side of a
 *  slide-up show/hide convention. */
export function anchorBelowScreen(heightPx: number, basis: EdgeBasis, extraPx = 40): number {

	return -basis.h / 2 - ( heightPx * basis.s ) / 2 - extraPx * basis.s;

}

/**
 * Same as `anchorBottom`, but for an element whose height is already resolved
 * to real on-screen px (e.g. sized from screen width, not from `basis.s`) —
 * so `realHeightPx` is used as-is, only `marginPx` gets the `basis.s` scale.
 * Using `anchorBottom` (which scales height by `basis.s` too) for such an
 * element is a real bug: on a small screen the anchor assumes a taller
 * element than what's actually rendered, so the whole thing floats above the
 * bottom edge with a gap instead of sitting flush against it.
 */
export function anchorBottomReal(realHeightPx: number, marginPx: number, basis: EdgeBasis): number {

	return -basis.h / 2 + realHeightPx / 2 + marginPx * basis.s;

}

/** Same as `anchorTop`, for an element with an already-resolved real height
 *  (see `anchorBottomReal` for why this distinction matters). */
export function anchorTopReal(realHeightPx: number, marginPx: number, basis: EdgeBasis): number {

	return basis.h / 2 - realHeightPx / 2 - marginPx * basis.s;

}

/** Same as `anchorBelowScreen`, for an element with an already-resolved real height. */
export function anchorBelowScreenReal(realHeightPx: number, basis: EdgeBasis, extraPx = 40): number {

	return -basis.h / 2 - realHeightPx / 2 - extraPx * basis.s;

}
