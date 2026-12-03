import gsap from 'gsap';
import { Vector3 } from 'three';
import type { UIRuntime } from './UIRuntime.js';
import type {
	UIAnchor,
	UIAnchorPoint,
	UIAnchorValue,
	UIAnimationPhase,
	UIAnimationPlaybackOptions,
	UIElement,
	UIImage,
	UIText,
} from './types.js';
export type UIPositionValue = number | `${ number }%`;

/** A screen/parent position, expressed from the top-left like CSS coordinates. */
export interface UIPointPosition {
	target?: never;
	x: UIPositionValue;
	y: UIPositionValue;
	space?: 'viewport' | 'screen' | 'parent';
	/** Point of this element placed at `x/y`. Defaults to its centre. */
	selfAnchor?: UIAnchorValue;
}

/** A position resolved from another mounted UI element. */
export interface UITargetPosition {
	/** `id` of the element whose bounds provide the destination. */
	target: string;
	/** Point of the target used as the destination. `anchor` is a short alias. */
	targetAnchor?: UIAnchorValue;
	anchor?: UIAnchorValue;
	/** Point of this element aligned with the destination. Defaults to its centre. */
	selfAnchor?: UIAnchorValue;
	/** Final offset in CSS-like screen coordinates: x right, y down. */
	offset?: { x?: number; y?: number };
}

export type UIPosition = UIPointPosition | UITargetPosition;

export interface UIMoveOptions {
	duration?: number;
	ease?: string;
	onComplete?: () => void;
}

export interface UIIdleOptions {
	/** Seconds without activity before `onIdle` runs. */
	delay: number;
	onIdle(): void;
	/** Runs once when activity interrupts the idle state. */
	onActivity?(): void;
	/** Starts listening immediately. Defaults to `true`. */
	autostart?: boolean;
}

const ANCHORS: Record<UIAnchor, UIAnchorPoint> = {
	'top-left': { x: 0, y: 0 }, top: { x: 0.5, y: 0 }, 'top-right': { x: 1, y: 0 },
	left: { x: 0, y: 0.5 }, center: { x: 0.5, y: 0.5 }, right: { x: 1, y: 0.5 },
	'bottom-left': { x: 0, y: 1 }, bottom: { x: 0.5, y: 1 }, 'bottom-right': { x: 1, y: 1 },
};

function anchor(value: UIAnchorValue | undefined): UIAnchorPoint {

	return typeof value === 'string' ? ANCHORS[ value ] : value ?? ANCHORS.center;

}

// Scratch vector for resolvePosition(), which runs on every move tick and for
// every attached element each frame.
const _destination = new Vector3();

function coordinate(value: UIPositionValue, size: number): number {

	return typeof value === 'number' ? value : size * parseFloat( value ) / 100;

}

function isTargetPosition(position: UIPosition): position is UITargetPosition {

	return typeof ( position as UITargetPosition ).target === 'string';

}

/** A step on one element. */
type ElementStep = { element: UIElementController } & (
	| { type: 'show' | 'hide' }
	| { type: 'position'; position: UIPosition }
	| { type: 'move'; position: UIPosition; options?: UIMoveOptions }
	| { type: 'animate'; name: UIAnimationPhase }
	| { type: 'playShader' | 'stopShader'; name: string }
	| { type: 'attach'; position: UIPosition }
	| { type: 'count'; value: number; options?: UICountOptions }
);

type SequenceStep =
	| ElementStep
	| { type: 'wait'; duration: number }
	| { type: 'call'; callback: () => void }
	| { type: 'together'; steps: SequenceStep[] };

/** How `countTo` runs a number up (or down) on a Text. */
export interface UICountOptions {
	/** Where it counts from. Defaults to where the last count ended, or `0`. */
	from?: number;
	/** Seconds. Defaults to `0.8`. */
	duration?: number;
	/** Defaults to `power1.out`. */
	ease?: string;
	/** How a value reads. Defaults to the whole number: `String(Math.round(value))`. */
	format?: (value: number) => string;
	onComplete?: () => void;
}

/** What an element stops when it is disposed. */
interface StoppableTimeline { stop(): unknown }

/** Every element a run of steps touches, and those it moves. */
function elementsOf(steps: SequenceStep[], all = new Set<UIElementController>(), moved = new Set<UIElementController>()) {

	for ( const step of steps ) {

		if ( step.type === 'together' ) elementsOf( step.steps, all, moved );
		else if ( 'element' in step ) {

			all.add( step.element );
			if ( step.type === 'move' ) moved.add( step.element );

		}

	}
	return { all, moved };

}

/** How `tapOn` brings a hand (or any pointer) to a target and presses it. */
export interface UITapOptions {
	/** Where it comes in from. Defaults to below the screen's bottom middle. */
	from?: UIPosition;
	/** Point of the target it taps. Defaults to its centre. */
	anchor?: UIAnchorValue;
	/** Its own point put there: the fingertip. Defaults to its centre. */
	selfAnchor?: UIAnchorValue;
	/** Moves it on from the tapped point, screen pixels: x right, y down. */
	offset?: { x?: number; y?: number };
	/** Seconds the way in takes. Defaults to `0.45`. */
	duration?: number;
	/** Ease of the way in. Defaults to `power2.out`. */
	ease?: string;
	/** Seconds between taps. Defaults to `0.6`. */
	pause?: number;
	/** Its own animations for pressing and letting go. Defaults to `['tapDown', 'tapUp']`. */
	press?: [ down: UIAnimationPhase, up: UIAnimationPhase ];
	/** The target's, played at the same moments, so it goes down with the fingertip. None by default. */
	targetPress?: [ down: UIAnimationPhase, up: UIAnimationPhase ];
	/** Played as it sets off, alongside the way in: one making it visible, say. */
	arrive?: UIAnimationPhase;
}

/**
 * Plays steps one after another: what element and UI timelines share. A step waits for its move,
 * animation or pause to end; `together` groups start at once; `loop` / `repeat` go round again.
 */
abstract class TimelineRunner {

	/** @internal Read by `together()` from the timeline it builds. */
	readonly steps: SequenceStep[] = [];
	private index = 0;
	private generation = 0;
	private repeating = false;
	private loopStart = 0;
	private readonly waits = new Set<gsap.core.Tween>();
	private touched?: { all: Set<UIElementController>; moved: Set<UIElementController> };

	waitFor(duration: number): this { this.steps.push( { type: 'wait', duration } ); return this; }
	call(callback: () => void): this { this.steps.push( { type: 'call', callback } ); return this; }
	/** Plays the whole sequence again whenever it ends. */
	repeat(value = true): this { this.repeating = value; this.loopStart = 0; return this; }
	/** What comes after this plays over and over, once what comes before it (an intro) has played once. */
	loop(): this { this.repeating = true; this.loopStart = this.steps.length; return this; }

	play(): this {

		this.stop();
		this.touched = elementsOf( this.steps );
		// Disposing any of them stops it.
		for ( const element of this.touched.all ) element.registerTimeline( this );
		this.index = 0;
		this.next( this.generation );
		return this;

	}

	restart(): this { return this.play(); }

	/** Stops where it is: its pauses, and the moves it started (elements stay where they got to). */
	stop(): this {

		this.generation++;
		for ( const wait of this.waits ) wait.kill();
		this.waits.clear();
		if ( this.touched ) {

			for ( const element of this.touched.moved ) element.stopMotion();
			for ( const element of this.touched.all ) element.unregisterTimeline( this );
			this.touched = undefined;

		}
		return this;

	}

	protected group(build: (steps: this) => unknown, timeline: this): this {

		build( timeline );
		this.steps.push( { type: 'together', steps: timeline.steps } );
		return this;

	}

	private next(generation: number): void {

		if ( generation !== this.generation ) return;
		if ( this.index >= this.steps.length ) {

			// An empty loop would spin on the spot.
			if ( !this.repeating || this.loopStart >= this.steps.length ) return;
			this.index = this.loopStart;

		}
		this.run( this.steps[ this.index++ ]!, generation, () => this.next( generation ) );

	}

	/** Starts one step; `then` runs once, when it ends (at once for an instant one). */
	private run(step: SequenceStep, generation: number, then: () => void): void {

		let advanced = false;
		const done = (): void => {

			if ( advanced || generation !== this.generation ) return;
			advanced = true;
			then();

		};
		switch ( step.type ) {

			case 'show': step.element.show(); done(); break;
			case 'hide': step.element.hide(); done(); break;
			case 'position': step.element.setPosition( step.position ); done(); break;
			case 'attach': step.element.attachTo( step.position ); done(); break;
			case 'move': step.element.runMove( step.position, step.options, done ); break;
			// An interrupted step (another animation on the node) still advances, so loops never stall.
			case 'animate': step.element.animate( step.name, { onComplete: done, onInterrupt: done } ); break;
			case 'playShader': step.element.playShader( step.name ); done(); break;
			case 'stopShader': step.element.stopShader( step.name ); done(); break;
			case 'count': step.element.countTo( step.value, { ...step.options, onComplete: () => { step.options?.onComplete?.(); done(); } } ); break;
			case 'wait': {

				const wait = gsap.delayedCall( step.duration, () => { this.waits.delete( wait ); done(); } );
				this.waits.add( wait );
				break;

			}
			case 'call': step.callback(); done(); break;
			case 'together': {

				let left = step.steps.length;
				if ( left === 0 ) { done(); break; }
				for ( const inner of step.steps ) this.run( inner, generation, () => { if ( --left === 0 ) done(); } );
				break;

			}

		}

	}

}

/** Reusable synchronous sequence for one element's movement, named animations, shaders and callbacks. */
export class UIElementTimeline extends TimelineRunner {

	constructor(private readonly element: UIElementController) { super(); }

	show(): this { this.steps.push( { element: this.element, type: 'show' } ); return this; }
	hide(): this { this.steps.push( { element: this.element, type: 'hide' } ); return this; }
	from(position: UIPosition): this { this.steps.push( { element: this.element, type: 'position', position } ); return this; }
	to(position: UIPosition, options?: UIMoveOptions): this { this.steps.push( { element: this.element, type: 'move', position, options } ); return this; }
	toTarget(target: string, options: Omit<UITargetPosition & UIMoveOptions, 'target'> = {}): this {

		const { duration, ease, onComplete, ...position } = options;
		return this.to( { target, ...position }, { duration, ease, onComplete } );

	}
	animate(name: UIAnimationPhase): this { this.steps.push( { element: this.element, type: 'animate', name } ); return this; }
	playShader(name: string): this { this.steps.push( { element: this.element, type: 'playShader', name } ); return this; }
	stopShader(name: string): this { this.steps.push( { element: this.element, type: 'stopShader', name } ); return this; }
	/** Keeps it on `position` from here on, through every relayout and resize, until another move. */
	attachTo(position: UIPosition): this { this.steps.push( { element: this.element, type: 'attach', position } ); return this; }
	/** Counts its text to `value` (see `UIElementController.countTo`); the next step waits for it. */
	countTo(value: number, options?: UICountOptions): this { this.steps.push( { element: this.element, type: 'count', value, options } ); return this; }
	/**
	 * Steps that start at once and all end before the next one: a move while it fades in, a
	 * press on the hand while one on its button. One move to a group (a second one replaces it).
	 */
	together(build: (steps: UIElementTimeline) => unknown): this {

		return this.group( build, new UIElementTimeline( this.element ) as this );

	}

}

/**
 * A sequence over the whole UI: each step names the element it is for. The way to keep several in
 * step (a hand and the button it presses, a title and the panel under it) without `call()`.
 *
 * ```ts
 * ui.timeline()
 *     .show('panel').animate('panel', 'enter')
 *     .together(t => t.animate('title', 'pop').to('coin', { target: 'counter' }, { duration: 0.6 }))
 *     .play();
 * ```
 */
export class UITimeline extends TimelineRunner {

	constructor(private readonly runtime: UIRuntime) { super(); }

	private el(id: string): UIElementController { return this.runtime.element( id ); }

	show(id: string): this { this.steps.push( { element: this.el( id ), type: 'show' } ); return this; }
	hide(id: string): this { this.steps.push( { element: this.el( id ), type: 'hide' } ); return this; }
	from(id: string, position: UIPosition): this { this.steps.push( { element: this.el( id ), type: 'position', position } ); return this; }
	to(id: string, position: UIPosition, options?: UIMoveOptions): this { this.steps.push( { element: this.el( id ), type: 'move', position, options } ); return this; }
	toTarget(id: string, target: string, options: Omit<UITargetPosition & UIMoveOptions, 'target'> = {}): this {

		const { duration, ease, onComplete, ...position } = options;
		return this.to( id, { target, ...position }, { duration, ease, onComplete } );

	}
	animate(id: string, name: UIAnimationPhase): this { this.steps.push( { element: this.el( id ), type: 'animate', name } ); return this; }
	playShader(id: string, name: string): this { this.steps.push( { element: this.el( id ), type: 'playShader', name } ); return this; }
	stopShader(id: string, name: string): this { this.steps.push( { element: this.el( id ), type: 'stopShader', name } ); return this; }
	attachTo(id: string, position: UIPosition): this { this.steps.push( { element: this.el( id ), type: 'attach', position } ); return this; }
	/** Counts a Text to `value` (see `UIElementController.countTo`); the next step waits for it. */
	countTo(id: string, value: number, options?: UICountOptions): this { this.steps.push( { element: this.el( id ), type: 'count', value, options } ); return this; }
	/** Steps that start at once, on any elements, and all end before the next one. */
	together(build: (steps: UITimeline) => unknown): this {

		return this.group( build, new UITimeline( this.runtime ) as this );

	}

}

/** Programmatic handle for any mounted Panel, Image, Button, Text or custom node. */
export class UIElementController implements UIElement {

	private motion?: gsap.core.Tween;
	private counting?: gsap.core.Tween;
	/** Where its last count got to. */
	private count?: number;
	private attachment?: UIPosition;
	private readonly timelines = new Set<StoppableTimeline>();

	constructor(private readonly runtime: UIRuntime, readonly id: string) {}

	setImage(image: UIImage): void { this.runtime.setImage( this.id, image ); }
	setVariant(variant: string): void { this.runtime.setVariant( this.id, variant ); }
	setText(text: UIText): void { this.runtime.setText( this.id, text ); }
	show(): void { this.runtime.show( this.id ); }
	hide(): void { this.runtime.hide( this.id ); }
	animate(name: UIAnimationPhase, options?: UIAnimationPlaybackOptions): void { this.runtime.animate( this.id, name, options ); }
	playShader(name: string): void { this.runtime.playShader( this.id, name ); }
	stopShader(name: string): void { this.runtime.stopShader( this.id, name ); }
	setShaderProgress(name: string, value: number): void { this.runtime.setShaderProgress( this.id, name, value ); }

	setPosition(position: UIPosition): this {

		this.detach();
		this.applyPosition( position );
		return this;

	}

	moveTo(position: UIPosition, options?: UIMoveOptions): this {

		this.detach();
		this.runMove( position, options );
		return this;

	}

	attachTo(position: UIPosition): this {

		this.stopMotion();
		this.attachment = position;
		this.runtime.trackElement( this );
		this.applyPosition( position );
		return this;

	}

	/**
	 * Runs its text up (or down) to `value`, a score ticking over: from where the last count got to
	 * (or `from`), a new text only when the shown number changes. A new count takes over from one
	 * still running, from where that one got to.
	 */
	countTo(value: number, options: UICountOptions = {}): this {

		this.counting?.kill();
		const format = options.format ?? ( ( current: number ) => String( Math.round( current ) ) );
		const state = { value: options.from ?? this.count ?? 0 };
		let shown: string | undefined;
		const show = (): void => {

			this.count = state.value;
			const text = format( state.value );
			if ( text !== shown ) { shown = text; this.setText( text ); }

		};
		show();
		this.counting = gsap.to( state, {
			value,
			duration: options.duration ?? 0.8,
			ease: options.ease ?? 'power1.out',
			onUpdate: show,
			onComplete: () => { state.value = value; show(); this.counting = undefined; options.onComplete?.(); },
		} );
		return this;

	}

	/** Back where its style lays it out: undoes setPosition / moveTo / attachTo. */
	resetPosition(): this {

		this.detach();
		this.stopMotion();
		this.runtime.root.clearRuntimePosition( this.id );
		return this;

	}

	detach(): this {

		this.attachment = undefined;
		this.runtime.untrackElement( this );
		return this;

	}

	timeline(): UIElementTimeline {

		return new UIElementTimeline( this );

	}

	/**
	 * A tutorial hand's tap: shows it, flies it in (from below the screen by default) to a target,
	 * keeps it there through resizes, and taps over and over, its target going down and up with it
	 * (`targetPress`). Returns the playing timeline: `stop()` it, or hide the hand, to end it.
	 */
	tapOn(target: string, options: UITapOptions = {}): UITimeline {

		const hand = this.id;
		const at: UITargetPosition = { target, anchor: options.anchor ?? 'center', selfAnchor: options.selfAnchor, offset: options.offset };
		const [ down, up ] = options.press ?? [ 'tapDown', 'tapUp' ];
		const press = ( own: UIAnimationPhase, its: UIAnimationPhase | undefined ) => ( steps: UITimeline ) => {

			steps.animate( hand, own );
			if ( its ) steps.animate( target, its );

		};
		return this.runtime.timeline()
			.from( hand, options.from ?? { x: '50%', y: '110%', space: 'viewport', selfAnchor: options.selfAnchor } )
			.show( hand )
			.together( steps => {

				steps.to( hand, at, { duration: options.duration ?? 0.45, ease: options.ease ?? 'power2.out' } );
				if ( options.arrive ) steps.animate( hand, options.arrive );

			} )
			.attachTo( hand, at )
			.loop()
			.waitFor( options.pause ?? 0.6 )
			.together( press( down, options.targetPress?.[ 0 ] ) )
			.together( press( up, options.targetPress?.[ 1 ] ) )
			.play();

	}

	/** @internal */
	runMove(position: UIPosition, options: UIMoveOptions = {}, after?: () => void): void {

		// A tween owns the element's position until it completes. Timelines call
		// runMove() directly (rather than public moveTo()), so detach here as the
		// single invariant; otherwise a previous attachTo() rewrites the tweened
		// coordinates every render and the element appears to jump to its target.
		this.detach();
		this.stopMotion();
		// From where it sits unanimated: an enter/exit scaling it meanwhile keeps its own offset on top.
		const { x: startX, y: startY } = this.runtime.root.getRuntimePosition( this.id );
		const progress = { value: 0 };
		this.motion = gsap.to( progress, {
			value: 1,
			duration: options.duration ?? 0.3,
			ease: options.ease ?? 'power2.out',
			onUpdate: () => {

				const destination = this.resolvePosition( position );
				this.runtime.root.setRuntimePosition(
					this.id,
					startX + ( destination.x - startX ) * progress.value,
					startY + ( destination.y - startY ) * progress.value,
				);

			},
			onComplete: () => { options.onComplete?.(); after?.(); },
		} );

	}

	/** @internal */
	stopMotion(): void {

		this.motion?.kill();
		this.motion = undefined;

	}

	/** @internal */
	registerTimeline(timeline: StoppableTimeline): void { this.timelines.add( timeline ); }
	/** @internal */
	unregisterTimeline(timeline: StoppableTimeline): void { this.timelines.delete( timeline ); }

	/** @internal */
	updateAttachment(): void {

		if ( this.attachment ) this.applyPosition( this.attachment );

	}

	/** @internal */
	dispose(): void {

		for ( const timeline of this.timelines ) timeline.stop();
		this.timelines.clear();
		this.counting?.kill();
		this.counting = undefined;
		this.stopMotion();
		this.detach();

	}

	private requireNode() {

		const node = this.runtime.get( this.id );
		if ( !node ) throw new Error( `Unknown UI node "${ this.id }"` );
		return node;

	}

	private applyPosition(position: UIPosition): void {

		const point = this.resolvePosition( position );
		this.runtime.root.setRuntimePosition( this.id, point.x, point.y );

	}

	private resolvePosition(position: UIPosition): Vector3 {

		const node = this.requireNode();
		const parent = node.parent?.block;
		const self = anchor( position.selfAnchor );
		// Updates the parent chain too, so `parent` below needs no second pass.
		node.block.updateWorldMatrix( true, false );
		const destinationWorld = _destination;

		if ( isTargetPosition( position ) ) {

			const target = this.runtime.get( position.target );
			if ( !target ) throw new Error( `Unknown target UI node "${ position.target }"` );
			const targetAnchor = anchor( position.targetAnchor ?? position.anchor );
			target.block.updateWorldMatrix( true, false );
			target.block.localToWorld( destinationWorld.set(
				( targetAnchor.x - 0.5 ) * target.size.w,
				( 0.5 - targetAnchor.y ) * target.size.h,
				0,
			) );
			destinationWorld.x += position.offset?.x ?? 0;
			destinationWorld.y -= position.offset?.y ?? 0;

		} else {

			const frame = position.space === 'parent' && node.parent
				? node.parent.size
				: this.runtime.viewport;
			const localX = -frame.w / 2 + coordinate( position.x, frame.w );
			const localY = frame.h / 2 - coordinate( position.y, frame.h );
			destinationWorld.set( localX, localY, 0 );
			if ( position.space === 'parent' && parent ) parent.localToWorld( destinationWorld );

		}

		// The node's base position (setRuntimePosition): its own scale and turn are left out, as they are
		// an animation's, which keeps its offset on top (scaling about the transformOrigin included).
		const local = parent ? parent.worldToLocal( destinationWorld ) : destinationWorld;
		local.x -= ( self.x - 0.5 ) * node.size.w;
		local.y -= ( 0.5 - self.y ) * node.size.h;
		// Callers read the result immediately; it is a shared scratch vector.
		return local;

	}

}

/** One shared activity timer; it creates no render-loop work. */
export class UIIdleController {

	private timer?: gsap.core.Tween;
	private idle = false;
	private listening = false;
	private readonly activity = (): void => { this.reset(); };

	constructor(private readonly runtime: UIRuntime, private readonly options: UIIdleOptions) {

		if ( options.delay < 0 ) throw new RangeError( 'Idle delay cannot be negative' );
		if ( options.autostart ?? true ) this.start();

	}

	start(): this {

		if ( !this.listening ) {

			this.listening = true;
			this.runtime.addActivityListener( this.activity );

		}
		return this.reset();

	}

	reset(): this {

		if ( !this.listening ) return this;
		if ( !this.timer ) {

			this.timer = gsap.delayedCall( this.options.delay, () => {

				this.idle = true;
				this.options.onIdle();

			} ).pause();

		}
		if ( this.idle ) {

			this.idle = false;
			this.options.onActivity?.();

		}
		// Reuse one delayed call across repeated activity notifications.
		this.timer.restart( true );
		return this;

	}

	stop(): this {

		this.timer?.kill();
		this.timer = undefined;
		if ( this.idle ) this.options.onActivity?.();
		this.idle = false;
		if ( this.listening ) this.runtime.removeActivityListener( this.activity );
		this.listening = false;
		return this;

	}

	dispose(): void {

		this.stop();
		this.runtime.unregisterIdleController( this );

	}

}
