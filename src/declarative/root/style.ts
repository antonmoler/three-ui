/** A declarative style, resolved against its basis, as the core's block options. */
import { Color } from 'three';
import type Block from '../../components/Block.js';
import { resolveDimension, type Dimension } from '../../style/dimension.js';
import type { InternalNode } from './node.js';
import type { UIDeclarativeStyle, UIFontWeight, UIViewport } from '../types.js';

export const JUSTIFY = { 'flex-start': 'start', 'flex-end': 'end' } as const;
// stretch: UIRoot sizes the children itself (stretchOf), and the core only centres them.
export const ALIGN = { 'flex-start': 'start', 'flex-end': 'end', stretch: 'center' } as const;

export function resolve(value: Dimension | undefined, basis: number, scale: number): number | undefined {

	return resolveDimension( value, basis, scale );

}

export function constrain(value: number, min: number | undefined, max: number | undefined): number {

	// Match CSS sizing: the minimum wins when it is greater than the maximum.
	return Math.max( min ?? Number.NEGATIVE_INFINITY, Math.min( max ?? Number.POSITIVE_INFINITY, value ) );

}

export function normalizedFontWeight(weight: UIFontWeight): number {

	const numeric = weight === 'normal' ? 400 : weight === 'bold' ? 700 : Number( weight );
	return Math.min( 0.18, Math.max( -0.1, ( numeric - 400 ) / 300 * 0.08 ) );

}

/**
 * What a node's background opacity is of its `opacity`: its style's backgroundOpacity, or none at
 * all for a Text that asks for no background (its box would cover what's behind its letters).
 */
export function backgroundFactor(node: InternalNode, style: UIDeclarativeStyle): number | undefined {

	if ( node.descriptor.type === 'Text' && style.backgroundColor === undefined && style.backgroundOpacity === undefined ) return 0;
	return style.backgroundOpacity;

}

/** One side of a style's margin or padding, resolved as blockOptions does: its own, else the all-round one. */
export function edgeOf(kind: 'margin' | 'padding', side: 'Top' | 'Right' | 'Bottom' | 'Left', style: UIDeclarativeStyle, basis: UIViewport): number {

	const own = style[ `${ kind }${ side }` ];
	if ( own !== undefined ) return resolve( own, side === 'Top' || side === 'Bottom' ? basis.h : basis.w, basis.s ) ?? 0;
	return resolve( style[ kind ], basis.h, basis.s ) ?? 0;

}

/** A style's one-side margins or paddings, resolved: top and bottom against the height, left and right the width. */
export function sides(kind: 'margin' | 'padding', style: UIDeclarativeStyle, basis: UIViewport): Record<string, number | undefined> {

	const out: Record<string, number | undefined> = {};
	for ( const side of [ 'Top', 'Right', 'Bottom', 'Left' ] as const ) {

		const value = style[ `${ kind }${ side }` ];
		if ( value !== undefined ) out[ `${ kind }${ side }` ] = resolve( value, side === 'Top' || side === 'Bottom' ? basis.h : basis.w, basis.s );

	}
	return out;

}

export function blockOptions(style: UIDeclarativeStyle, basis: UIViewport, background?: number): Parameters<Block['set']>[0] {

	const fontSize = resolve( style.fontSize, basis.w, basis.s ) ?? 24 * basis.s;
	// A colour asked for is drawn: a Panel starts with no background at all.
	const backgroundOpacity = background === 0 ? 0
		: style.opacity !== undefined || background !== undefined || style.backgroundColor !== undefined
			? ( style.opacity ?? 1 ) * ( background ?? 1 ) : undefined;

	return {
		...( style.margin !== undefined ? { margin: resolve( style.margin, basis.h, basis.s ) } : {} ),
		...( style.padding !== undefined ? { padding: resolve( style.padding, basis.h, basis.s ) } : {} ),
		...sides( 'margin', style, basis ),
		...sides( 'padding', style, basis ),
		...( style.textBoxEdge !== undefined ? { textBoxEdge: style.textBoxEdge } : {} ),
		...( style.textFit !== undefined ? { bestFit: style.textFit } : {} ),
		...( style.imageSlice !== undefined ? {
			backgroundSize: 'slice',
			backgroundSlice: style.imageSlice,
			backgroundSliceScale: ( style.imageSliceScale ?? 1 ) * basis.s,
		} : {} ),
		...( style.flexDirection ? { contentDirection: style.flexDirection } : {} ),
		...( style.flexWrap ? { flexWrap: style.flexWrap } : {} ),
		...( style.overflow ? { hiddenOverflow: style.overflow === 'hidden' } : {} ),
		...( style.justifyContent ? { justifyContent: JUSTIFY[ style.justifyContent as keyof typeof JUSTIFY ] ?? style.justifyContent } : {} ),
		...( style.alignItems ? { alignItems: ALIGN[ style.alignItems as keyof typeof ALIGN ] ?? style.alignItems } : {} ),
		...( style.backgroundColor !== undefined ? { backgroundColor: new Color( style.backgroundColor ) } : {} ),
		...( backgroundOpacity !== undefined ? { backgroundOpacity } : {} ),
		...( style.borderColor !== undefined ? { borderColor: new Color( style.borderColor ) } : {} ),
		...( style.borderOpacity !== undefined ? { borderOpacity: style.borderOpacity } : {} ),
		...( style.borderRadius !== undefined ? { borderRadius: style.borderRadius * basis.s } : {} ),
		...( style.borderWidth !== undefined ? { borderWidth: style.borderWidth * basis.s } : {} ),
		...( style.fontSize !== undefined ? { fontSize } : {} ),
		...( style.fontWeight !== undefined ? { fontWeight: normalizedFontWeight( style.fontWeight ) } : {} ),
		...( style.color !== undefined ? { fontColor: new Color( style.color ) } : {} ),
		...( style.opacity !== undefined ? { fontOpacity: Math.min( 1, Math.max( 0, style.opacity ) ) } : {} ),
		...( style.textAlign !== undefined ? { textAlign: style.textAlign } : {} ),
		...( style.letterSpacing !== undefined ? { letterSpacing: style.letterSpacing * basis.s / fontSize } : {} ),
		...( style.textStrokeWidth !== undefined ? { fontOutlineWidth: Math.min( 0.45, Math.max( 0, style.textStrokeWidth * basis.s / fontSize ) ) } : {} ),
		...( style.textStrokeColor !== undefined ? { fontOutlineColor: new Color( style.textStrokeColor ) } : {} ),
		...( style.textStrokeExpand !== undefined ? { fontOutlineExpand: Math.max( 0, style.textStrokeExpand ) } : {} ),
	};

}

/**
 * A layout's block options, plus a reset for every one its style set last time and no longer does
 * (only then: an animation may own it meanwhile), back to what it was before the style set it.
 */
export function styledOptions(node: InternalNode, options: Parameters<Block['set']>[0]): Parameters<Block['set']>[0] {

	const styled = node.styled ??= { keys: new Set(), before: new Map() };
	const block: Record<string, unknown> = node.block;
	const keys = new Set( Object.keys( options ) );
	for ( const key of keys ) if ( !styled.before.has( key ) ) styled.before.set( key, block[ key ] );
	const out = options as Record<string, unknown>;
	for ( const key of styled.keys ) if ( !keys.has( key ) ) out[ key ] = styled.before.get( key );
	styled.keys = keys;
	return options;

}
