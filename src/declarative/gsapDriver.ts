import gsap from 'gsap';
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
	};

}

function pivot(context: UIAnimationContext): { x: number; y: number } {

	const origin = context.transformOrigin ?? { x: 0.5, y: 0.5 };
	return {
		x: ( origin.x - 0.5 ) * context.size.w,
		y: ( 0.5 - origin.y ) * context.size.h,
	};

}

function transformedPivot(context: UIAnimationContext): { x: number; y: number } {

	const point = pivot( context );
	const scale = context.block.scale.x;
	const rotation = context.block.rotation.z;
	const cos = Math.cos( rotation );
	const sin = Math.sin( rotation );
	return {
		x: scale * ( cos * point.x - sin * point.y ),
		y: scale * ( sin * point.x + cos * point.y ),
	};

}

function offsets(context: UIAnimationContext): { x: number; y: number } {

	const point = pivot( context );
	const transformed = transformedPivot( context );
	return {
		x: context.block.position.x - context.baseX - point.x + transformed.x,
		y: context.block.position.y - context.baseY - point.y + transformed.y,
	};

}

function applyPosition(context: UIAnimationContext, x: number, y: number): void {

	const point = pivot( context );
	const transformed = transformedPivot( context );
	context.block.position.x = context.baseX + x + point.x - transformed.x;
	context.block.position.y = context.baseY + y + point.y - transformed.y;

}

function createProxy(context: UIAnimationContext): TweenProxy {

	return {
		get opacity() { return context.block.getBackgroundOpacity(); },
		// Declarative Text renders its glyphs through a child MSDF material while
		// Image/Panel render through the block background. Treat abstract opacity
		// as node opacity and update both channels, so identical enter/exit specs
		// fade every component type instead of hiding text abruptly on completion.
		set opacity(value: number) { context.block.set( { backgroundOpacity: value, fontOpacity: value } ); },
		get scale() { return context.block.scale.x; },
		set scale(value: number) {

			const current = offsets( context );
			context.block.scale.set( value, value, 1 );
			applyPosition( context, current.x, current.y );

		},
		get x() { return offsets( context ).x; },
		set x(value: number) {

			applyPosition( context, value, offsets( context ).y );

		},
		get y() { return offsets( context ).y; },
		set y(value: number) {

			applyPosition( context, offsets( context ).x, value );

		},
		get rotation() { return context.block.rotation.z; },
		set rotation(value: number) {

			const current = offsets( context );
			context.block.rotation.z = value;
			applyPosition( context, current.x, current.y );

		},
	};

}

export class GsapUIAnimationDriver implements UIAnimationDriver {

	private proxies = new Map<number, { proxy: TweenProxy; context: UIAnimationContext }>();

	private proxy(context: UIAnimationContext): TweenProxy {

		let entry = this.proxies.get( context.block.id );
		if ( !entry ) {

			const stableContext = { ...context };
			entry = { proxy: createProxy( stableContext ), context: stableContext };
			this.proxies.set( context.block.id, entry );

		} else Object.assign( entry.context, context );
		return entry.proxy;

	}

	play(context: UIAnimationContext, animation: UIAnimation, options?: UIAnimationPlaybackOptions): gsap.core.Tween {

		const proxy = this.proxy( context );
		gsap.killTweensOf( proxy );
		const to = {
			...resolveState( animation.to, context ),
			duration: animation.duration ?? 0.3,
			delay: animation.delay ?? 0,
			ease: animation.ease ?? 'power2.out',
			repeat: animation.repeat ?? 0,
			yoyo: animation.yoyo ?? false,
			onComplete: options?.onComplete,
		};
		if ( animation.from ) return gsap.fromTo( proxy, resolveState( animation.from, context ), to );
		return gsap.to( proxy, to );

	}

	apply(context: UIAnimationContext, state: UIAnimationState): void {

		const proxy = this.proxy( context );
		gsap.set( proxy, resolveState( state, context ) );

	}

	stop(block: import('../components/Block.js').default): void {

		const entry = this.proxies.get( block.id );
		if ( entry ) gsap.killTweensOf( entry.proxy );

	}

}
