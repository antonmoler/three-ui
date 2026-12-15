/**
 * Declarative, RN-`StyleSheet`-flavoured layer on top of `Block` — exposed as
 * `@antonmoler/three-ui/style`. Everything here is pure and basis-driven (no global
 * viewport/window state): an app wanting "defaults to the current screen"
 * ergonomics wraps `applyStyle`/`resolveEdgeY`/`hiddenEdgeY`/`pickBreakpoint`
 * with its own viewport singleton at the call site — see this package's
 * README for the pattern.
 */
export type { Dimension } from './dimension.js';
export { resolveDimension } from './dimension.js';

export type { EdgeBasis } from './edgeAnchor.js';
export {
	anchorBottom, anchorTop, anchorBelowScreen,
	anchorBottomReal, anchorTopReal, anchorBelowScreenReal,
} from './edgeAnchor.js';

export type { Breakpoint } from './breakpoint.js';
export { pickBreakpoint, DEFAULT_TABLET_MIN_PX } from './breakpoint.js';

export type { UIStyle, StyleBasis } from './uiStyle.js';
export { createStyles, applyStyle, resolveEdgeY, hiddenEdgeY } from './uiStyle.js';
