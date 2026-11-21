export type Breakpoint = 'portrait' | 'landscape' | 'tablet';

/** Default width/height threshold (real px) above which a portrait screen is
 *  treated as a tablet rather than a phone. */
export const DEFAULT_TABLET_MIN_PX = 700;

/**
 * The common 3-way breakpoint split for a mobile/tablet-flavoured UI:
 * landscape orientation, tablet-width portrait, or plain phone portrait.
 * Pass `tabletMinPx` if `DEFAULT_TABLET_MIN_PX` isn't the right cutoff for a
 * given app.
 */
export function pickBreakpoint(basis: { w: number; h: number }, tabletMinPx = DEFAULT_TABLET_MIN_PX): Breakpoint {

	if ( basis.w > basis.h ) return 'landscape';
	if ( Math.min( basis.w, basis.h ) >= tabletMinPx ) return 'tablet';
	return 'portrait';

}
