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

type SequenceStep =
	| { type: 'show' | 'hide' }
	| { type: 'position'; position: UIPosition }
	| { type: 'move'; position: UIPosition; options?: UIMoveOptions }
	| { type: 'animate'; name: UIAnimationPhase }
	| { type: 'wait'; duration: number }
	| { type: 'call'; callback: () => void }
	| { type: 'playShader' | 'stopShader'; name: string }
	| { type: 'attach'; position: UIPosition }
	| { type: 'together'; steps: SequenceStep[] };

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

/** Reusable synchronous sequence for movement, named animations, shaders and callbacks. */
export class UIElementTimeline {

	/** @internal Read by `together()` from the timeline it builds. */
	readonly steps: SequenceStep[] = [];
	private index = 0;
	private generation = 0;
	private repeating = false;
	private loopStart = 0;
	private readonly waits = new Set<gsap.core.Tween>();

	constructor(private readonly element: UIElementController) {}

	show(): this { this.steps.push( { type: 'show' } ); return this; }
	hide(): this { this.steps.push( { type: 'hide' } ); return this; }
	from(position: UIPosition): this { this.steps.push( { type: 'position', position } ); return this; }
	to(position: UIPosition, options?: UIMoveOptions): this { this.steps.push( { type: 'move', position, options } ); return this; }
	toTarget(target: string, options: Omit<UITargetPosition & UIMoveOptions, 'target'> = {}): this {

		const { duration, ease, onComplete, ...position } = options;
		return this.to( { target, ...position }, { duration, ease, onComplete } );

	}
	animate(name: UIAnimationPhase): this { this.steps.push( { type: 'animate', name } ); return this; }
	waitFor(duration: number): this { this.steps.push( { type: 'wait', duration } ); return this; }
	call(callback: () => void): this { this.steps.push( { type: 'call', callback } ); return this; }
	playShader(name: string): this { this.steps.push( { type: 'playShader', name } ); return this; }
	stopShader(name: string): this { this.steps.push( { type: 'stopShader', name } ); return this; }
	/** Keeps it on `position` from here on, through every relayout and resize, until another move. */
	attachTo(position: UIPosition): this { this.steps.push( { type: 'attach', position } ); return this; }
	/**
	 * Steps that start at once and all end before the next one: a move while it fades in, a
	 * press on the hand while one on its button. One move to a group (a second one replaces it).
	 */
	together(build: (steps: UIElementTimeline) => unknown): this {

		const group = new UIElementTimeline( this.element );
		build( group );
		this.steps.push( { type: 'together', steps: group.steps } );
		return this;

	}
	/** Plays the whole sequence again whenever it ends. */
	repeat(value = true): this { this.repeating = value; this.loopStart = 0; return this; }
	/** What comes after this plays over and over, once what comes before it (an intro) has played once. */
	loop(): this { this.repeating = true; this.loopStart = this.steps.length; return this; }

	play(): this {

		this.stop();
		this.element.registerTimeline( this );
		this.index = 0;
		const generation = this.generation;
		this.next( generation );
		return this;

	}

	restart(): this { return this.play(); }

	stop(): this {

		this.generation++;
		for ( const wait of this.waits ) wait.kill();
		this.waits.clear();
		this.element.stopMotion();
		this.element.unregisterTimeline( this );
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

	/** Starts one step; `done` runs once, when it ends (at once for an instant one). */
	private run(step: SequenceStep, generation: number, then: () => void): void {

		let advanced = false;
		const done = (): void => {

			if ( advanced || generation !== this.generation ) return;
			advanced = true;
			then();

		};
		switch ( step.type ) {

			case 'show': this.element.show(); done(); break;
			case 'hide': this.element.hide(); done(); break;
			case 'position': this.element.setPosition( step.position ); done(); break;
			case 'attach': this.element.attachTo( step.position ); done(); break;
			case 'move': this.element.runMove( step.position, step.options, done ); break;
			// An interrupted step (another animation on the node) still advances, so loops never stall.
			case 'animate': this.element.animate( step.name, { onComplete: done, onInterrupt: done } ); break;
			case 'wait': {

				const wait = gsap.delayedCall( step.duration, () => { this.waits.delete( wait ); done(); } );
				this.waits.add( wait );
				break;

			}
			case 'call': step.callback(); done(); break;
			case 'playShader': this.element.playShader( step.name ); done(); break;
			case 'stopShader': this.element.stopShader( step.name ); done(); break;
			case 'together': {

				let left = step.steps.length;
				if ( left === 0 ) { done(); break; }
				for ( const inner of step.steps ) this.run( inner, generation, () => { if ( --left === 0 ) done(); } );
				break;

			}

		}

	}

}

/** Programmatic handle for any mounted Panel, Image, Button, Text or custom node. */
export class UIElementController implements UIElement {

	private motion?: gsap.core.Tween;
	private attachment?: UIPosition;
	private readonly timelines = new Set<UIElementTimeline>();

	constructor(private readonly runtime: UIRuntime, readonly id: string) {}

	setImage(image: UIImage): void { this.runtime.setImage( this.id, image ); }
	setVariant(variant: string): void { this.runtime.setVariant( this.id, variant ); }
	setText(text: string): void { this.runtime.setText( this.id, text ); }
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
	tapOn(target: string, options: UITapOptions = {}): UIElementTimeline {

		const at: UITargetPosition = { target, anchor: options.anchor ?? 'center', selfAnchor: options.selfAnchor, offset: options.offset };
		const [ down, up ] = options.press ?? [ 'tapDown', 'tapUp' ];
		const press = ( hand: UIAnimationPhase, button: UIAnimationPhase | undefined ) => ( steps: UIElementTimeline ) => {

			steps.animate( hand );
			if ( button ) steps.call( () => this.runtime.animate( target, button ) );

		};
		const arrive = options.arrive;
		return this.timeline()
			.from( options.from ?? { x: '50%', y: '110%', space: 'viewport', selfAnchor: options.selfAnchor } )
			.show()
			.together( steps => {

				steps.to( at, { duration: options.duration ?? 0.45, ease: options.ease ?? 'power2.out' } );
				if ( arrive ) steps.animate( arrive );

			} )
			.attachTo( at )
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
	registerTimeline(timeline: UIElementTimeline): void { this.timelines.add( timeline ); }
	/** @internal */
	unregisterTimeline(timeline: UIElementTimeline): void { this.timelines.delete( timeline ); }

	/** @internal */
	updateAttachment(): void {

		if ( this.attachment ) this.applyPosition( this.attachment );

	}

	/** @internal */
	dispose(): void {

		for ( const timeline of this.timelines ) timeline.stop();
		this.timelines.clear();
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
