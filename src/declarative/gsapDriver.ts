import gsap from 'gsap';
import type Block from '../components/Block.js';
import type {
	UIAnimation,
	UIAnimationContext,
	UIAnimationDriver,
	UIAnimationPlaybackOptions,
	UIAnimationPosition,
	UIAnimationState,
} from './types.js';

interface TweenProxy {
	opacity: number;
	scale: number;
	x: number;
	y: number;
	rotation: number;
	groupOpacity: number;
}

function resolvePosition(value: UIAnimationPosition | undefined, basis: number): number | undefined {

	if ( value === undefined ) return undefined;
	if ( typeof value === 'number' ) return value;
	return basis * parseFloat( value ) / 100;

}

function resolveState(state: UIAnimationState, context: UIAnimationContext): Partial<TweenProxy> {

	return {
		...( state.opacity !== undefined ? { opacity: state.opacity } : {} ),
		...( state.scale !== undefined ? { scale: state.scale } : {} ),
		...( state.x !== undefined ? { x: resolvePosition( state.x, context.size.w )! } : {} ),
		...( state.y !== undefined ? { y: resolvePosition( state.y, context.size.h )! } : {} ),
		...( state.rotation !== undefined ? { rotation: state.rotation } : {} ),
		...( state.groupOpacity !== undefined ? { groupOpacity: state.groupOpacity } : {} ),
	};

}

/** Block fields written directly by the opacity fast path (no `set()` per tick). */
interface OpacityTarget {
	backgroundOpacity?: number;
	fontOpacity?: number;
	backgroundUniforms: { u_opacity: { value: number } };
}

interface ProxyEntry {
	proxy: TweenProxy;
	context: UIAnimationContext;
	/** Subtree renders text, so font opacity must go through `set()` to reach the glyph materials. */
	hasText: boolean;
}

// Pivot math is written out per axis so tween setters allocate nothing per tick.
function pivotX(context: UIAnimationContext): number {

	return ( ( context.transformOrigin?.x ?? 0.5 ) - 0.5 ) * context.size.w;

}

function pivotY(context: UIAnimationContext): number {

	return ( 0.5 - ( context.transformOrigin?.y ?? 0.5 ) ) * context.size.h;

}

/** How far the pivot moved under the block's current scale and rotation. */
function pivotShiftX(context: UIAnimationContext, px: number, py: number): number {

	if ( px === 0 && py === 0 ) return 0;
	const rotation = context.block.rotation.z;
	return context.block.scale.x * ( Math.cos( rotation ) * px - Math.sin( rotation ) * py ) - px;

}

function pivotShiftY(context: UIAnimationContext, px: number, py: number): number {

	if ( px === 0 && py === 0 ) return 0;
	const rotation = context.block.rotation.z;
	return context.block.scale.x * ( Math.sin( rotation ) * px + Math.cos( rotation ) * py ) - py;

}

function offsetX(context: UIAnimationContext): number {

	return context.block.position.x - context.baseX + pivotShiftX( context, pivotX( context ), pivotY( context ) );

}

function offsetY(context: UIAnimationContext): number {

	return context.block.position.y - context.baseY + pivotShiftY( context, pivotX( context ), pivotY( context ) );

}

function applyPosition(context: UIAnimationContext, x: number, y: number): void {

	const px = pivotX( context );
	const py = pivotY( context );
	context.block.position.x = context.baseX + x - pivotShiftX( context, px, py );
	context.block.position.y = context.baseY + y - pivotShiftY( context, px, py );

}

function subtreeHasText(block: Block): boolean {

	let found = false;
	block.traverse( object => { if ( ( object as { isText?: boolean } ).isText ) found = true; } );
	return found;

}

const FONT_OPACITY = { fontOpacity: 1 };

function createProxy(entry: ProxyEntry): TweenProxy {

	const context = entry.context;
	return {
		// The node's opacity: its background's, over what share of it the background takes; with no
		// background (a bare Text), its letters'.
		get opacity() {

			const factor = context.backgroundOpacity ?? 1;
			return factor > 0 ? context.block.getBackgroundOpacity() / factor : context.block.getFontOpacity();

		},
		// Declarative Text renders its glyphs through a child MSDF material while
		// Image/Panel render through the block background. Treat abstract opacity
		// as node opacity and update both channels, so identical enter/exit specs
		// fade every component type instead of hiding text abruptly on completion.
		// Background opacity goes straight to its uniform (the property stays in
		// sync for later layout passes); only text-bearing subtrees pay for set().
		set opacity(value: number) {

			const target = context.block as unknown as OpacityTarget;
			const background = value * ( context.backgroundOpacity ?? 1 );
			if ( target.backgroundOpacity !== background ) {

				target.backgroundOpacity = background;
				target.backgroundUniforms.u_opacity.value = background;

			}
			if ( !entry.hasText ) target.fontOpacity = value;
			else if ( target.fontOpacity !== value ) {

				FONT_OPACITY.fontOpacity = value;
				context.block.set( FONT_OPACITY );

			}

		},
		get scale() { return context.block.scale.x; },
		set scale(value: number) {

			const x = offsetX( context );
			const y = offsetY( context );
			context.block.scale.set( value, value, 1 );
			applyPosition( context, x, y );

		},
		get x() { return offsetX( context ); },
		set x(value: number) { applyPosition( context, value, offsetY( context ) ); },
		get y() { return offsetY( context ); },
		set y(value: number) { applyPosition( context, offsetX( context ), value ); },
		// Read by UIRoot before each render, down the node's subtree.
		get groupOpacity() { return ( context.block.userData.uiGroupOpacity as number | undefined ) ?? 1; },
		set groupOpacity(value: number) { context.block.userData.uiGroupOpacity = value; },
		get rotation() { return context.block.rotation.z; },
		set rotation(value: number) {

			const x = offsetX( context );
			const y = offsetY( context );
			context.block.rotation.z = value;
			applyPosition( context, x, y );

		},
	};

}

export class GsapUIAnimationDriver implements UIAnimationDriver {

	private readonly entries = new Map<number, ProxyEntry>();

	private proxy(context: UIAnimationContext): TweenProxy {

		let entry = this.entries.get( context.block.id );
		if ( !entry ) {

			const created = { context: { ...context }, hasText: subtreeHasText( context.block ) } as ProxyEntry;
			created.proxy = createProxy( created );
			this.entries.set( context.block.id, created );
			entry = created;

		} else {

			Object.assign( entry.context, context );
			entry.hasText = subtreeHasText( context.block );

		}
		return entry.proxy;

	}

	play(context: UIAnimationContext, animation: UIAnimation, options?: UIAnimationPlaybackOptions): gsap.core.Tween {

		const proxy = this.proxy( context );
		// Killing fires each replaced tween's onInterrupt, so callers never lose
		// their completion (press feedback, exits, timelines).
		gsap.killTweensOf( proxy );
		const to = {
			...resolveState( animation.to, context ),
			duration: animation.duration ?? 0.3,
			delay: animation.delay ?? 0,
			ease: animation.ease ?? 'power2.out',
			repeat: animation.repeat ?? 0,
			yoyo: animation.yoyo ?? false,
			onComplete: options?.onComplete,
			onInterrupt: options?.onInterrupt,
		};
		if ( animation.from ) return gsap.fromTo( proxy, resolveState( animation.from, context ), to );
		return gsap.to( proxy, to );

	}

	apply(context: UIAnimationContext, state: UIAnimationState): void {

		const proxy = this.proxy( context );
		gsap.set( proxy, resolveState( state, context ) );

	}

	/** Running tweens keep playing against the new layout base and size. */
	rebase(context: UIAnimationContext): void {

		const entry = this.entries.get( context.block.id );
		if ( entry ) Object.assign( entry.context, context );

	}

	stop(block: Block): void {

		const entry = this.entries.get( block.id );
		if ( entry ) gsap.killTweensOf( entry.proxy );

	}

	dispose(): void {

		const entries = [ ...this.entries.values() ];
		this.entries.clear();
		for ( const entry of entries ) gsap.killTweensOf( entry.proxy );

	}

}
