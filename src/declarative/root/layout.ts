/**
 * Declarative layout: each node's size (its style's, its parent's flexGrow or stretch, else its
 * content's), its block options, its absolute place, its shadow; then its children, in a grid or
 * the core's flex. The core then places flex children (UpdateManager.update, after a relayout).
 */
import { Color, type Texture } from 'three';
import type Block from '../../components/Block.js';
import { pickBreakpoint } from '../../style/breakpoint.js';
import { marginAcross, paddingAcross, type Edged } from '../../utils/block-layout/Edges.js';
import { UIShadow } from '../shadow.js';
import type { UIDeclarativeStyle, UIResolvedSize, UIViewport } from '../types.js';
import { imageSize, type InternalNode } from './node.js';
import { backgroundFactor, blockOptions, constrain, edgeOf, resolve, styledOptions } from './style.js';

/** What layout reads of its UIRoot. */
export interface UILayoutHost {
	readonly root: InternalNode | undefined;
	readonly viewport: UIViewport | undefined;
	/** A style asked for overflow: 'hidden'. */
	clip(): void;
}

export class UILayout {

	constructor(private readonly host: UILayoutHost) {}

	layout(node: InternalNode, basis: UIViewport): void {

		node.basis = basis;
		const breakpoint = pickBreakpoint( this.host.viewport! );
		const style = this.styleOf( node );
		node.resolvedStyle = style;
		if ( style.overflow === 'hidden' ) this.host.clip();
		node.block.autoLayout = style.position !== 'absolute' && !node.runtimePosition && node.parent?.resolvedStyle.display !== 'grid';
		const left = resolve( style.left, basis.w, basis.s );
		const right = resolve( style.right, basis.w, basis.s );
		const top = resolve( style.top, basis.h, basis.s );
		const bottom = resolve( style.bottom, basis.h, basis.s );
		const { w, h } = this.boxSize( node, style, basis, node.grown, this.stretchOf( node, style, basis ) );
		node.size = { w, h };
		// Flex gap: a percentage is of this node's own main axis (as CSS's of its content box). Grid
		// lays its cells out itself, from the same style.gap (below).
		const row = ( style.flexDirection ?? 'column' ).startsWith( 'row' );
		const gap = style.display === 'grid' ? undefined : resolve( style.gap, row ? w : h, basis.s );
		node.block.set( styledOptions( node, this.styleOptions( node, style, basis, w, h ) ) );
		if ( style.position === 'absolute' || node === this.host.root ) {

			let x = resolve( style.x, basis.w, basis.s ) ?? 0;
			let y = resolve( style.y, basis.h, basis.s ) ?? 0;
			if ( left !== undefined ) x = -basis.w / 2 + left + w / 2;
			else if ( right !== undefined ) x = basis.w / 2 - right - w / 2;
			if ( top !== undefined ) y = basis.h / 2 - top - h / 2;
			else if ( bottom !== undefined ) y = -basis.h / 2 + bottom + h / 2;
			node.block.position.set( x, y, node.block.position.z );

		}
		this.layoutShadow( node, style, basis );
		// Spans resolve against the same basis as the Text's own style (a resize scales them too).
		if ( node.currentText !== undefined && typeof node.currentText !== 'string' ) this.applySpans( node, basis );
		// Its style's group fade, like its opacity, set again on each layout; gone with the style, gone.
		if ( style.groupOpacity !== undefined ) node.block.userData.uiGroupOpacity = Math.min( 1, Math.max( 0, style.groupOpacity ) );
		else if ( node.styledGroup ) delete node.block.userData.uiGroupOpacity;
		node.styledGroup = style.groupOpacity !== undefined;
		// Placed by code: there, whatever its style says.
		if ( node.runtimePosition ) node.block.position.set( node.runtimePosition.x, node.runtimePosition.y, node.block.position.z );

		if ( style.display === 'grid' ) {

			const columns = Math.max( 1, Math.floor( style.gridTemplateColumns ?? 1 ) );
			const childStyle = ( child: InternalNode ) => ( {
				...child.descriptor.style,
				...child.descriptor.responsive?.[ breakpoint ],
			} );
			const flowChildren = node.children.filter( child => childStyle( child ).position !== 'absolute' );
			const rows = Math.max( 1, Math.ceil( flowChildren.length / columns ) );
			const gap = resolve( style.gap, w, basis.s ) ?? 0;
			const cellW = Math.max( 0, ( w - gap * ( columns - 1 ) ) / columns );
			const cellH = Math.max( 0, ( h - gap * ( rows - 1 ) ) / rows );
			let flowIndex = 0;
			for ( const child of node.children ) {

				if ( childStyle( child ).position === 'absolute' ) {

					this.layout( child, { w, h, s: basis.s } );
					continue;

				}
				const index = flowIndex++;
				const column = index % columns;
				const row = Math.floor( index / columns );
				this.layout( child, { w: cellW, h: cellH, s: basis.s } );
				if ( !child.runtimePosition ) child.block.position.set(
					-w / 2 + cellW / 2 + column * ( cellW + gap ),
					h / 2 - cellH / 2 - row * ( cellH + gap ),
					child.block.position.z,
				);

			}

		} else {

			for ( const child of node.children ) {

				child.grown = undefined;
				this.layout( child, { w, h, s: basis.s } );

			}
			this.growChildren( node, row, gap ?? 0 );

		}

	}

	/** A node's style: its own, and its breakpoint's over it. */
	styleOf(node: InternalNode): UIDeclarativeStyle {

		return { ...node.descriptor.style, ...node.descriptor.responsive?.[ pickBreakpoint( this.host.viewport! ) ] };

	}

	/**
	 * Its size in `basis`: its style's width and height (or its insets', its aspect ratio's, its
	 * image's), `grown` by its parent's flexGrow, `stretch`ed across by its parent's alignItems;
	 * an axis none of them sets fits its content (text, or flow children), padding included.
	 */
	private boxSize(node: InternalNode, style: UIDeclarativeStyle, basis: UIViewport, grown?: InternalNode['grown'], stretch?: InternalNode['grown']): UIResolvedSize {

		const natural = node.descriptor.image instanceof Object ? imageSize( node.descriptor.image as Texture ) : undefined;
		const aspect = style.aspectRatio ?? node.imageAspect;
		const left = resolve( style.left, basis.w, basis.s );
		const right = resolve( style.right, basis.w, basis.s );
		const top = resolve( style.top, basis.h, basis.s );
		const bottom = resolve( style.bottom, basis.h, basis.s );
		let w = resolve( style.width, basis.w, basis.s );
		let h = resolve( style.height, basis.h, basis.s );
		const minWidth = resolve( style.minWidth, basis.w, basis.s );
		const maxWidth = resolve( style.maxWidth, basis.w, basis.s );
		const minHeight = resolve( style.minHeight, basis.h, basis.s );
		const maxHeight = resolve( style.maxHeight, basis.h, basis.s );
		// Match CSS absolute positioning: when both opposing insets are present
		// and that axis has no explicit size, stretch through the remaining space.
		// This keeps fixed-size decorations and fluid rails in one coordinate
		// system across responsive aspect ratios.
		if ( w === undefined && left !== undefined && right !== undefined ) w = basis.w - left - right;
		if ( h === undefined && top !== undefined && bottom !== undefined ) h = basis.h - top - bottom;
		if ( grown?.axis === 'w' ) w = grown.size;
		if ( grown?.axis === 'h' ) h = grown.size;
		if ( w === undefined && stretch?.axis === 'w' ) w = stretch.size;
		if ( h === undefined && stretch?.axis === 'h' ) h = stretch.size;
		if ( w !== undefined ) w = constrain( w, minWidth, maxWidth );
		if ( h !== undefined ) h = constrain( h, minHeight, maxHeight );
		if ( w !== undefined && h === undefined && aspect ) h = constrain( w / aspect, minHeight, maxHeight );
		if ( h !== undefined && w === undefined && aspect ) w = constrain( h * aspect, minWidth, maxWidth );
		if ( natural || node === this.host.root ) {

			if ( w === undefined ) w = constrain( natural ? natural.w * basis.s : basis.w, minWidth, maxWidth );
			if ( h === undefined ) h = constrain( natural ? natural.h * basis.s : basis.h, minHeight, maxHeight );

		}
		// Fit to its content. Text first takes its width (its longest line), then wraps at it,
		// which max/minWidth may have changed, for its height.
		let content: UIResolvedSize | undefined;
		if ( w === undefined ) {

			content = this.contentSize( node, style, basis );
			w = constrain( content.w || 1, minWidth, maxWidth );
			if ( h === undefined && aspect ) h = constrain( w / aspect, minHeight, maxHeight );

		}
		if ( h === undefined ) {

			if ( !content || ( this.isText( node ) && w !== content.w ) ) content = this.contentSize( node, style, basis, w );
			h = constrain( content.h || 1, minHeight, maxHeight );

		}
		return { w, h };

	}

	/** A Text: its size is its lines'. */
	private isText(node: InternalNode): boolean {

		return node.block.childrenInlines.length > 0;

	}

	/**
	 * What its content takes, padding included: a Text's lines (no wider than `width`, if given),
	 * or its flow children's own sizes end to end on its main axis (with margins and gaps), the
	 * largest across; a grid's, its columns of its largest child. Percentages in a child are of
	 * `basis` where this node's size is what is being found.
	 */
	private contentSize(node: InternalNode, style: UIDeclarativeStyle, basis: UIViewport, width?: number): UIResolvedSize {

		const padX = edgeOf( 'padding', 'Left', style, basis ) + edgeOf( 'padding', 'Right', style, basis );
		const padY = edgeOf( 'padding', 'Top', style, basis ) + edgeOf( 'padding', 'Bottom', style, basis );
		if ( this.isText( node ) ) {

			// Measured in its own style (fontSize, letterSpacing, spans): set it first.
			node.block.set( styledOptions( node, this.styleOptions( node, style, basis, node.block.width ?? 1, node.block.height ?? 1 ) ) );
			if ( node.currentText !== undefined && typeof node.currentText !== 'string' ) this.applySpans( node, basis );
			const lines = node.block.measureInlines( width === undefined ? Infinity : Math.max( 0, width - padX ) );
			return { w: lines.width + padX, h: lines.height + padY };

		}
		const childBasis = { w: width ?? basis.w, h: basis.h, s: basis.s };
		const flow = node.children.filter( child => this.styleOf( child ).position !== 'absolute' );
		const sizes = flow.map( child => {

			const childStyle = this.styleOf( child );
			const size = this.boxSize( child, childStyle, childBasis );
			return {
				w: size.w + edgeOf( 'margin', 'Left', childStyle, childBasis ) + edgeOf( 'margin', 'Right', childStyle, childBasis ),
				h: size.h + edgeOf( 'margin', 'Top', childStyle, childBasis ) + edgeOf( 'margin', 'Bottom', childStyle, childBasis ),
			};

		} );
		if ( !sizes.length ) return { w: padX, h: padY };
		if ( style.display === 'grid' ) {

			const columns = Math.min( sizes.length, Math.max( 1, Math.floor( style.gridTemplateColumns ?? 1 ) ) );
			const rows = Math.ceil( sizes.length / columns );
			const gap = resolve( style.gap, childBasis.w, basis.s ) ?? 0;
			const cellW = Math.max( ...sizes.map( size => size.w ) ), cellH = Math.max( ...sizes.map( size => size.h ) );
			return { w: columns * cellW + gap * ( columns - 1 ) + padX, h: rows * cellH + gap * ( rows - 1 ) + padY };

		}
		const row = ( style.flexDirection ?? 'column' ).startsWith( 'row' );
		const main = row ? 'w' : 'h', cross = row ? 'h' : 'w';
		const gap = resolve( style.gap, row ? childBasis.w : childBasis.h, basis.s ) ?? 0;
		// Wrapping in a known width: rows as FlexWrap breaks them, stacked.
		const room = row && style.flexWrap === 'wrap' && width !== undefined ? width - padX : Infinity;
		let mainSize = 0, crossSize = 0, lineMain = 0, lineCross = 0, count = 0;
		for ( const size of sizes ) {

			const next = count ? lineMain + gap + size[ main ] : size[ main ];
			if ( count && next > room + 1e-6 ) {

				mainSize = Math.max( mainSize, lineMain );
				crossSize += lineCross + gap;
				lineMain = size[ main ];
				lineCross = size[ cross ];
				count = 1;
				continue;

			}
			lineMain = next;
			lineCross = Math.max( lineCross, size[ cross ] );
			count++;

		}
		mainSize = Math.max( mainSize, lineMain );
		crossSize += lineCross;
		return row ? { w: mainSize + padX, h: crossSize + padY } : { w: crossSize + padX, h: mainSize + padY };

	}

	/**
	 * alignItems: 'stretch': a flow child with no size of its own across fills its parent's content
	 * box that way, less its own margins (not in a grid, nor across wrapped lines).
	 */
	private stretchOf(node: InternalNode, style: UIDeclarativeStyle, basis: UIViewport): InternalNode['grown'] {

		const parent = node.parent;
		if ( !parent || !node.block.autoLayout ) return undefined;
		const parentStyle = parent.resolvedStyle;
		if ( parentStyle.alignItems !== 'stretch' || parentStyle.display === 'grid' || parentStyle.flexWrap === 'wrap' ) return undefined;
		const row = ( parentStyle.flexDirection ?? 'column' ).startsWith( 'row' );
		const axis = row ? 'h' : 'w';
		const size = row
			? parent.size.h - paddingAcross( parent.block as Edged, 'height' ) - edgeOf( 'margin', 'Top', style, basis ) - edgeOf( 'margin', 'Bottom', style, basis )
			: parent.size.w - paddingAcross( parent.block as Edged, 'width' ) - edgeOf( 'margin', 'Left', style, basis ) - edgeOf( 'margin', 'Right', style, basis );
		return { axis, size: Math.max( 0, size ) };

	}

	/** The block options a node's style sets, at its size. */
	styleOptions(node: InternalNode, style: UIDeclarativeStyle, basis: UIViewport, w: number, h: number): Parameters<Block['set']>[0] {

		// Flex gap: a percentage is of this node's own main axis (as CSS's of its content box). Grid
		// lays its cells out itself, from the same style.gap.
		const row = ( style.flexDirection ?? 'column' ).startsWith( 'row' );
		const gap = style.display === 'grid' ? undefined : resolve( style.gap, row ? w : h, basis.s );
		return { width: w, height: h, ...blockOptions( style, basis, backgroundFactor( node, style ) ), ...( gap !== undefined ? { gap } : {} ) };

	}

	/**
	 * flexGrow: the room its flow children leave on its main axis (inside its padding, less their
	 * margins and the gaps), handed to those with a flexGrow in proportion, on top of their own size.
	 */
	private growChildren(node: InternalNode, row: boolean, gap: number): void {

		const flow = node.children.filter( child => child.block.autoLayout );
		const growing = flow.filter( child => ( child.resolvedStyle.flexGrow ?? 0 ) > 0 );
		if ( !growing.length ) return;
		const axis = row ? 'w' : 'h';
		const dimension = row ? 'width' : 'height';
		let room = node.size[ axis ] - paddingAcross( node.block as Edged, dimension ) - gap * ( flow.length - 1 );
		for ( const child of flow ) room -= child.size[ axis ] + marginAcross( child.block as Edged, dimension );
		if ( room <= 0 ) return;
		const total = growing.reduce( ( sum, child ) => sum + child.resolvedStyle.flexGrow!, 0 );
		for ( const child of growing ) {

			child.grown = { axis, size: child.size[ axis ] + room * child.resolvedStyle.flexGrow! / total };
			this.layout( child, child.basis! );

		}

	}

	/** Puts its shadow under it, at its size; hides it once its style no longer has one. */
	private layoutShadow(node: InternalNode, style: UIDeclarativeStyle, basis: UIViewport): void {

		const wanted = style.shadowColor !== undefined || style.shadowOpacity !== undefined || style.shadowRadius !== undefined
			|| style.shadowSpread !== undefined || style.shadowOffset !== undefined;
		if ( !wanted ) {

			if ( node.shadow ) node.shadow.visible = false;
			return;

		}
		if ( !node.shadow ) {

			node.shadow = new UIShadow( node.block );
			node.block.add( node.shadow );

		}
		node.shadow.update( {
			color: new Color( style.shadowColor ?? 0x000000 ),
			opacity: Math.min( 1, Math.max( 0, style.shadowOpacity ?? 1 ) ),
			blur: ( style.shadowRadius ?? 8 ) * basis.s,
			spread: ( style.shadowSpread ?? 0 ) * basis.s,
			offsetX: ( style.shadowOffset?.width ?? 0 ) * basis.s,
			offsetY: ( style.shadowOffset?.height ?? 0 ) * basis.s,
			radius: ( style.borderRadius ?? 0 ) * basis.s,
		}, node.size.w, node.size.h, node.block.userData.uiRenderOrder as number );

	}

	/** A Text's spans, each its own style over the Text's, resolved as the Text's own is. */
	applySpans(node: InternalNode, basis: UIViewport): void {

		const text = node.currentText;
		const target = node.block as unknown as { setSpans?: (spans: { content: string; options: Record<string, unknown> }[]) => void };
		if ( typeof text === 'string' || !text || !target.setSpans ) return;
		const style = node.resolvedStyle;
		target.setSpans( text.map( span => ( {
			content: span.text,
			options: blockOptions( { ...style, ...span.style }, basis ) as Record<string, unknown>,
		} ) ) );

	}

}
