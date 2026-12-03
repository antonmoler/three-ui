import { Color } from 'three';
import type Block from '../components/Block.js';
import type { BlockOptions } from '../components/core/MeshUIComponent.js';
import type { Dimension } from './dimension.js';
import { resolveDimension } from './dimension.js';
import { anchorBottomReal, anchorTopReal, anchorBelowScreenReal, type EdgeBasis } from './edgeAnchor.js';

/**
 * RN-`StyleSheet`-flavoured style for a `Block`. NOT a full RN/CSS clone —
 * only what maps onto what `Block.set()` really supports: a single scalar
 * `margin`/`padding` on every side, and `marginTop`, `paddingLeft` and the
 * rest for one side each (top and bottom resolved against basis `h`, left and
 * right against `w`). No `paddingHorizontal`-style shorthands.
 *
 * `flexDirection`/`justifyContent`/`alignItems` use RN's own value spelling
 * (`'flex-start'`/`'flex-end'` etc.) and get translated to this library's
 * differently-spelled equivalents (`'start'`/`'end'`) by `applyStyle` — so a
 * consumer never needs to know this library uses different words for the
 * same flexbox concept. There's no RN `flexWrap`/`flexGrow`/`flexBasis` here
 * — the layout engine doesn't implement wrapping or grow/shrink at all, so
 * there's nothing honest to map them onto.
 *
 * `bottom`/`top` are the one thing with no `Block` equivalent at all — it has
 * no `position: absolute`. They route through `edgeAnchor.ts` instead: "this
 * block's own real height in from the screen/viewport edge" (see
 * `applyStyle`/`resolveEdgeY`).
 */
export interface UIStyle {
	/** Number = design px (scaled by basis `s`); `'NN%'` string = fraction of basis `w`/`h`. */
	width?: Dimension;
	height?: Dimension;
	/** Same `Dimension` convention as `width`/`height`, resolved against basis
	 *  `h`, on every side. */
	margin?: Dimension;
	padding?: Dimension;
	/** One side's, over `margin`/`padding`: top and bottom of basis `h`, left and right of `w`. */
	marginTop?: Dimension;
	marginRight?: Dimension;
	marginBottom?: Dimension;
	marginLeft?: Dimension;
	paddingTop?: Dimension;
	paddingRight?: Dimension;
	paddingBottom?: Dimension;
	paddingLeft?: Dimension;
	/** RN's `flexDirection` — spelled identically, this library uses the same words. */
	flexDirection?: 'row' | 'row-reverse' | 'column' | 'column-reverse';
	/** RN's `justifyContent` spelling; mapped onto this library's 'start'/'end'. */
	justifyContent?: 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
	/** RN's `alignItems` spelling (no 'baseline' — this library has no such concept). */
	alignItems?: 'flex-start' | 'flex-end' | 'center' | 'stretch';
	/** '#rrggbb' / CSS name / 0xrrggbb — anything `THREE.Color`'s constructor accepts. */
	backgroundColor?: string | number;
	backgroundOpacity?: number;
	borderColor?: string | number;
	borderOpacity?: number;
	/** Design px, scaled by basis `s` — same convention as `width`/`height`. */
	borderRadius?: number;
	borderWidth?: number;
	/**
	 * Anchor this Block's root `.position.y` `marginPx` (design px, scaled by
	 * basis `s`) in from the bottom/top edge of `basis` — only meaningful
	 * together with `height`/a resolvable height in the same call (the anchor
	 * needs to know the real resolved height *synchronously*; a Block's own
	 * `.size` only updates on the next library `update()` pass, too late to
	 * read back here — see `resolveEdgeY` for the case where height comes
	 * from something else, like an aspect ratio, instead of this style's
	 * own `height`).
	 */
	bottom?: number;
	top?: number;
}

/**
 * RN's `StyleSheet.create` — an identity function whose only job is to give
 * each entry a contextual `UIStyle` type, so callers write plain object
 * literals (`{ width: '86%', bottom: 90 }`) without an `as UIStyle`/
 * `as Dimension` cast on every field. Returns the object unchanged — unlike
 * RN there's no runtime stylesheet ID/registry here, nothing here would
 * benefit from one.
 *
 * `const T` (TS 5+): infers literal types for every property exactly like
 * `as const` would, so callers never need to write `as const` themselves —
 * including for extra, non-`UIStyle` fields a caller's own style group adds,
 * which get no contextual type from the `UIStyle` constraint and would
 * otherwise widen to plain `string`/`number`.
 */
export function createStyles<const T extends Record<string, UIStyle>>(styles: T): T {

	return styles;

}

const JUSTIFY_CONTENT: Record<NonNullable<UIStyle['justifyContent']>, NonNullable<BlockOptions['justifyContent']>> = {
	'flex-start': 'start',
	'flex-end': 'end',
	center: 'center',
	'space-between': 'space-between',
	'space-around': 'space-around',
	'space-evenly': 'space-evenly',
};

const ALIGN_ITEMS: Record<NonNullable<UIStyle['alignItems']>, NonNullable<BlockOptions['alignItems']>> = {
	'flex-start': 'start',
	'flex-end': 'end',
	center: 'center',
	stretch: 'stretch',
};

/**
 * What `width`/`height`/`margin`/`padding` resolve their `Dimension`
 * percentages against, plus the design-px scale for their plain-number form,
 * and (via `EdgeBasis`) what `bottom`/`top` anchor against. A plain `number`
 * is shorthand for `{ w: n, h: n, s: 1 }` — the common case of "a child sized
 * relative to one parent px size, no separate design-px scale" (asymmetric
 * width/height or a real scale factor still need the full object form).
 * `bottom`/`top` always mean *this basis's* edge — pass a viewport for the
 * screen edge, or simply don't set `bottom`/`top` in a style resolved
 * against a non-viewport basis (e.g. a parent Block's size).
 */
export type StyleBasis = { w: number; h: number; s: number } | number;

function normalizeBasis(basis: StyleBasis): { w: number; h: number; s: number } {

	return typeof basis === 'number' ? { w: basis, h: basis, s: 1 } : basis;

}

/**
 * Resolve `style` and apply it to `block` (size/spacing/flex/border/color)
 * and, if `bottom`/`top` is set alongside a resolvable `height`, its root Y
 * position against `basis`. Returns the resolved real px width/height, in
 * case the caller needs them for further manual layout (e.g. positioning a
 * child at a fraction of this block's real height).
 */
export function applyStyle(block: Block, style: UIStyle, basis: StyleBasis): { width?: number; height?: number } {

	const b = normalizeBasis( basis );
	const opts: Partial<BlockOptions> = {};

	const width = resolveDimension( style.width, b.w, b.s );
	const height = resolveDimension( style.height, b.h, b.s );
	if ( width !== undefined ) opts.width = width;
	if ( height !== undefined ) opts.height = height;
	if ( style.margin !== undefined ) opts.margin = resolveDimension( style.margin, b.h, b.s );
	if ( style.padding !== undefined ) opts.padding = resolveDimension( style.padding, b.h, b.s );
	for ( const kind of [ 'margin', 'padding' ] as const ) for ( const side of [ 'Top', 'Right', 'Bottom', 'Left' ] as const ) {

		const value = style[ `${ kind }${ side }` ];
		if ( value !== undefined ) opts[ `${ kind }${ side }` ] = resolveDimension( value, side === 'Top' || side === 'Bottom' ? b.h : b.w, b.s );

	}
	if ( style.flexDirection !== undefined ) opts.contentDirection = style.flexDirection;
	if ( style.justifyContent !== undefined ) opts.justifyContent = JUSTIFY_CONTENT[ style.justifyContent ];
	if ( style.alignItems !== undefined ) opts.alignItems = ALIGN_ITEMS[ style.alignItems ];
	if ( style.backgroundColor !== undefined ) opts.backgroundColor = new Color( style.backgroundColor );
	if ( style.backgroundOpacity !== undefined ) opts.backgroundOpacity = style.backgroundOpacity;
	if ( style.borderColor !== undefined ) opts.borderColor = new Color( style.borderColor );
	if ( style.borderOpacity !== undefined ) opts.borderOpacity = style.borderOpacity;
	if ( style.borderRadius !== undefined ) opts.borderRadius = style.borderRadius * b.s;
	if ( style.borderWidth !== undefined ) opts.borderWidth = style.borderWidth * b.s;
	block.set( opts );

	if ( height !== undefined ) {

		if ( style.bottom !== undefined ) block.position.y = anchorBottomReal( height, style.bottom, b as EdgeBasis );
		else if ( style.top !== undefined ) block.position.y = anchorTopReal( height, style.top, b as EdgeBasis );

	}

	return { width, height };

}

/**
 * Pure version of the `bottom`/`top` resolution in `applyStyle`, for callers
 * that need the raw Y number rather than applying it to a Block immediately
 * — e.g. as a gsap tween target, or when the real height comes from
 * something other than this style's own `height` (like an aspect ratio,
 * known only after a texture loads). Consumers should only ever need this or
 * `applyStyle` for edge-anchoring — never `edgeAnchor.ts` directly.
 */
export function resolveEdgeY(style: Pick<UIStyle, 'bottom' | 'top'>, realHeightPx: number, basis: StyleBasis): number {

	const b = normalizeBasis( basis );
	if ( style.bottom !== undefined ) return anchorBottomReal( realHeightPx, style.bottom, b as EdgeBasis );
	if ( style.top !== undefined ) return anchorTopReal( realHeightPx, style.top, b as EdgeBasis );
	return 0;

}

/**
 * The "fully offscreen below the bottom edge" Y for an element of
 * `realHeightPx` against `basis` — the hidden side of a slide-up show/hide
 * convention.
 */
export function hiddenEdgeY(realHeightPx: number, basis: StyleBasis, extraPx = 40): number {

	const b = normalizeBasis( basis );
	return anchorBelowScreenReal( realHeightPx, b as EdgeBasis, extraPx );

}
