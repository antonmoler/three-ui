/**
 * Declarative input: hit-testing (zIndex order, modals, overflow clips, hitSlop), presses with
 * their press/release animations, hover, keyboard focus and keys. UIRoot hands it the nodes.
 */
import { Vector3 } from 'three';
import { paddingOf } from '../../utils/block-layout/Edges.js';
import type {
	UIAnimationContext, UIEventController, UIAnimationDriver, UIElement, UIInteractionEvent, UIKey, UIKeyboardEvent, UIViewport,
} from '../types.js';
import {
	animationSeconds, compareStack, hasPointerEvents, isArrowKey, nowSeconds, PRESS_SETTLE_GRACE, setPressVisual,
	type InternalNode, type PressInteraction,
} from './node.js';

/** What input reads of its UIRoot. */
export interface UIInputHost {
	/** The UI handed to event handlers. */
	readonly ui: UIEventController;
	readonly nodes: readonly InternalNode[];
	readonly disabledNodes: ReadonlySet<InternalNode>;
	readonly root: InternalNode | undefined;
	readonly viewport: UIViewport | undefined;
	readonly driver: UIAnimationDriver;
	animationContext(node: InternalNode): UIAnimationContext;
	element(node: InternalNode): UIElement;
	find(id: string): InternalNode | undefined;
}

export class UIInput {

	/** Nodes with pointerEnter/pointerLeave; hover hit-tests are skipped without them. */
	private hoverNodeCount = 0;
	private readonly interactiveNodes: InternalNode[] = [];
	private readonly interactiveNodeSet = new Set<InternalNode>();
	private readonly focusableNodes: InternalNode[] = [];
	private readonly pressHandlers = new Map<string, Set<() => void>>();
	private pressed?: InternalNode;
	private pressInteraction?: PressInteraction;
	private hovered?: InternalNode;
	private focused?: InternalNode;
	private readonly hitPoint = new Vector3();
	private readonly focusOrigin = new Vector3();
	private readonly focusCandidate = new Vector3();

	constructor(private readonly host: UIInputHost) {}

	/** True when some node reacts to pointerEnter/pointerLeave, so hover needs hit-testing. */
	get hasHoverHandlers(): boolean { return this.hoverNodeCount > 0; }

	/** True while a pointer press that started on a UI node is held. */
	get isPressing(): boolean { return this.pressed !== undefined; }

	/** A node just built: hit-tested if it has pointer events (or onPress handlers), focusable if it says so. */
	register(node: InternalNode): void {

		const descriptor = node.descriptor;
		if ( descriptor.events?.pointerEnter || descriptor.events?.pointerLeave ) this.hoverNodeCount++;
		if ( hasPointerEvents( descriptor ) || ( descriptor.id && this.pressHandlers.has( descriptor.id ) ) ) this.ensureInteractive( node );
		if ( descriptor.focusable ) this.focusableNodes.push( node );

	}

	/** Hit-test priority follows zIndex (built nodes come in tree order). */
	sort(): void {

		this.interactiveNodes.sort( compareStack );

	}

	/** A subtree going inactive: its focus, its held press and its hover are dropped (no press event). */
	disable(node: InternalNode): void {

		if ( this.focused && this.isInside( this.focused, node ) ) this.clearFocus();
		if ( this.pressed && this.isInside( this.pressed, node ) ) this.abandonPress();
		if ( this.pressInteraction && this.isInside( this.pressInteraction.node, node ) ) this.pressInteraction = undefined;
		if ( this.hovered && this.isInside( this.hovered, node ) ) this.hovered = undefined;

	}

	/** Forgets everything (the UI is destroyed). Pending state first: stopping tweens fires their interrupts. */
	reset(): void {

		this.pressed = undefined;
		this.pressInteraction = undefined;
		this.hovered = undefined;
		this.focused = undefined;
		this.pressHandlers.clear();
		this.interactiveNodes.length = 0;
		this.interactiveNodeSet.clear();
		this.focusableNodes.length = 0;
		this.hoverNodeCount = 0;

	}

	private interactionEvent(target: InternalNode, currentTarget: InternalNode = target): UIInteractionEvent {

		return {
			target: this.host.element( target ),
			currentTarget: this.host.element( currentTarget ),
			ui: this.host.ui,
		};

	}

	onPress(id: string, handler: () => void): void {

		let handlers = this.pressHandlers.get( id );
		if ( !handlers ) {

			handlers = new Set();
			this.pressHandlers.set( id, handlers );

		}
		handlers.add( handler );
		const node = this.host.find( id );
		if ( node ) this.ensureInteractive( node );

	}

	clearFocus(): void { this.setFocused( undefined ); }

	setFocused(node: InternalNode | undefined): void {

		if ( node === this.focused ) return;
		const previous = this.focused;
		this.focused = node;
		if ( previous ) previous.descriptor.events?.blur?.( this.interactionEvent( previous ) );
		if ( node ) node.descriptor.events?.focus?.( this.interactionEvent( node ) );

	}

	private moveFocus(key: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'): boolean {

		const modal = this.topModal();
		const eligible = (node: InternalNode): boolean => this.isVisible( node ) && ( !modal || node.descriptor.modalExempt || this.isInside( node, modal ) );
		if ( !this.focused || !eligible( this.focused ) ) {

			for ( const node of this.focusableNodes ) {

				if ( !eligible( node ) ) continue;
				this.setFocused( node );
				return true;

			}
			return false;

		}
		this.host.root?.block.updateMatrixWorld( true );
		this.focused.block.getWorldPosition( this.focusOrigin );
		let best: InternalNode | undefined;
		let bestScore = Number.POSITIVE_INFINITY;
		for ( const candidate of this.focusableNodes ) {

			if ( candidate === this.focused || !eligible( candidate ) ) continue;
			candidate.block.getWorldPosition( this.focusCandidate );
			const dx = this.focusCandidate.x - this.focusOrigin.x;
			const dy = this.focusCandidate.y - this.focusOrigin.y;
			const primary = key === 'ArrowRight' ? dx : key === 'ArrowLeft' ? -dx : key === 'ArrowUp' ? dy : -dy;
			if ( primary <= 0.001 ) continue;
			const cross = key === 'ArrowRight' || key === 'ArrowLeft' ? Math.abs( dy ) : Math.abs( dx );
			const score = primary + cross * 2;
			if ( score < bestScore ) {

				best = candidate;
				bestScore = score;

			}

		}
		if ( !best ) return false;
		this.setFocused( best );
		return true;

	}

	private dispatchPress(node: InternalNode): void {

		node.descriptor.events?.press?.( this.interactionEvent( node ) );
		if ( node.descriptor.id ) for ( const handler of this.pressHandlers.get( node.descriptor.id ) ?? [] ) handler();

	}

	keyDown(key: UIKey): boolean {

		const modal = this.topModal();
		const target = this.focused && this.isVisible( this.focused ) && ( !modal || this.focused.descriptor.modalExempt || this.isInside( this.focused, modal ) ) ? this.focused : undefined;
		let defaultPrevented = false;
		let propagationStopped = false;
		let currentTargetElement: UIElement | undefined;
		let callbackHandled = false;
		if ( target ) {

			const event: UIKeyboardEvent = {
				key,
				target: this.host.element( target ),
				get currentTarget() { return currentTargetElement!; },
				ui: this.host.ui,
				preventDefault: () => { defaultPrevented = true; },
				stopPropagation: () => { propagationStopped = true; },
				get defaultPrevented() { return defaultPrevented; },
			};
			for ( let current: InternalNode | null = target; current && !propagationStopped; current = current.parent ) {

				const handler = current.descriptor.events?.keyDown;
				if ( !handler ) continue;
				currentTargetElement = this.host.element( current );
				handler( event );
				callbackHandled = true;

			}

		}
		if ( defaultPrevented ) return true;
		if ( isArrowKey( key ) ) return this.moveFocus( key ) || callbackHandled;
		if ( key === 'Enter' && target ) {

			this.dispatchPress( target );
			return true;

		}
		return callbackHandled;

	}

	private ensureInteractive(node: InternalNode): void {

		if ( this.interactiveNodeSet.has( node ) ) return;
		this.interactiveNodeSet.add( node );
		this.interactiveNodes.push( node );
		// Hit-test priority must follow zIndex, also for onPress() after mount.
		this.interactiveNodes.sort( compareStack );

	}

	private hit(node: InternalNode, x: number, y: number): boolean {

		// Not where an overflow: 'hidden' above cuts it off.
		for ( let clip = node.parent; clip; clip = clip.parent ) {

			if ( clip.resolvedStyle.overflow !== 'hidden' ) continue;
			const at = clip.block.worldToLocal( this.hitPoint.set( x, y, 0 ) );
			const box = clip.block;
			if ( at.x < -clip.size.w / 2 + paddingOf( box, 'Left' ) || at.x > clip.size.w / 2 - paddingOf( box, 'Right' )
				|| at.y < -clip.size.h / 2 + paddingOf( box, 'Bottom' ) || at.y > clip.size.h / 2 - paddingOf( box, 'Top' ) ) return false;

		}
		const local = node.block.worldToLocal( this.hitPoint.set( x, y, 0 ) );
		const slop = node.descriptor.hitSlop;
		if ( slop === undefined ) return Math.abs( local.x ) <= node.size.w / 2 && Math.abs( local.y ) <= node.size.h / 2;
		const s = this.host.viewport?.s ?? 1;
		const side = ( value: number | undefined ) => ( value ?? 0 ) * s;
		const edges = typeof slop === 'number' ? { top: slop, right: slop, bottom: slop, left: slop } : slop;
		return local.x >= -node.size.w / 2 - side( edges.left ) && local.x <= node.size.w / 2 + side( edges.right )
			&& local.y >= -node.size.h / 2 - side( edges.bottom ) && local.y <= node.size.h / 2 + side( edges.top );

	}

	isVisible(node: InternalNode): boolean {

		for ( let current: InternalNode | null = node; current; current = current.parent ) {

			if ( !current.block.visible || this.host.disabledNodes.has( current ) ) return false;

		}
		return true;

	}

	private isRendered(node: InternalNode): boolean {

		for ( let current: InternalNode | null = node; current; current = current.parent ) {

			if ( !current.block.visible ) return false;

		}
		return true;

	}

	isInside(node: InternalNode, ancestor: InternalNode): boolean {

		for ( let current: InternalNode | null = node; current; current = current.parent ) {

			if ( current === ancestor ) return true;

		}
		return false;

	}

	private topModal(): InternalNode | undefined {

		let top: InternalNode | undefined;
		for ( const node of this.host.nodes ) if ( node.descriptor.modal && this.isRendered( node ) && ( !top || compareStack( node, top ) > 0 ) ) top = node;
		return top;

	}

	private hitInteractive(x: number, y: number): InternalNode | undefined {

		this.host.root?.block.updateMatrixWorld( true );
		const modal = this.topModal();
		for ( let i = this.interactiveNodes.length - 1; i >= 0; i-- ) {

			const node = this.interactiveNodes[ i ]!;
			if ( modal && !node.descriptor.modalExempt && !this.isInside( node, modal ) ) continue;
			if ( !this.isVisible( node ) ) continue;
			if ( this.hit( node, x, y ) ) return node;

		}
		return undefined;

	}

	pointerMove(x: number, y: number): boolean {

		// Hover hit-testing walks the whole tree; skip it when nobody listens.
		if ( this.hoverNodeCount === 0 ) return false;
		const next = this.hitInteractive( x, y );
		if ( next === this.hovered ) return next !== undefined;
		const previous = this.hovered;
		this.hovered = next;
		if ( previous ) previous.descriptor.events?.pointerLeave?.( this.interactionEvent( previous ) );
		if ( next ) next.descriptor.events?.pointerEnter?.( this.interactionEvent( next ) );
		return next !== undefined;

	}

	pointerDown(x: number, y: number): boolean {

		const pending = this.pressInteraction;
		if ( pending?.released ) {

			// Keep a completed tap atomic: another tap on the UI must not kill its
			// release tween. Taps that miss the UI still reach the game.
			if ( nowSeconds() < pending.deadline ) return this.hitInteractive( x, y ) !== undefined;
			// The driver never settled it (custom driver without onInterrupt):
			// unblock input without firing a late, surprising press.
			pending.inside = false;
			this.completePressInteraction( pending );

		}
		// A press whose pointerup never arrived (lost outside the canvas).
		if ( this.pressed ) this.pointerCancel();
		const node = this.hitInteractive( x, y );
		if ( !node ) return false;
		this.pressed = node;
		if ( node.descriptor.focusable ) this.setFocused( node );
		setPressVisual( node.block, true );
		node.descriptor.events?.pressStart?.( this.interactionEvent( node ) );
		const animation = node.descriptor.animation?.press;
		if ( animation ) {

			const interaction: PressInteraction = { node, released: false, inside: false, completed: false, releasing: false, deadline: Number.POSITIVE_INFINITY };
			this.pressInteraction = interaction;
			// Interrupted feedback (another animation on this node, resize) counts
			// as finished, so the press event and input are never lost.
			const settle = (): void => {

				interaction.completed = true;
				if ( interaction.released ) this.finishPressInteraction( interaction );

			};
			if ( animationSeconds( animation ) === Number.POSITIVE_INFINITY ) interaction.completed = true;
			this.host.driver.play( this.host.animationContext( node ), animation, { onComplete: settle, onInterrupt: settle } );

		} else this.pressInteraction = undefined;
		return true;

	}

	private finishPressInteraction(interaction: PressInteraction): void {

		if ( this.pressInteraction !== interaction ) return;
		const release = interaction.node.descriptor.animation?.release;
		if ( release && !interaction.releasing && this.isVisible( interaction.node ) ) {

			interaction.releasing = true;
			const done = (): void => { this.completePressInteraction( interaction ); };
			this.host.driver.play( this.host.animationContext( interaction.node ), release, { onComplete: done, onInterrupt: done } );
			return;

		}
		this.completePressInteraction( interaction );

	}

	private completePressInteraction(interaction: PressInteraction): void {

		if ( this.pressInteraction !== interaction ) return;
		this.pressInteraction = undefined;
		const press = interaction.node.descriptor.animation?.press;
		if ( press?.from ) this.host.driver.apply( this.host.animationContext( interaction.node ), press.from );
		if ( interaction.inside && this.isVisible( interaction.node ) ) this.dispatchPress( interaction.node );

	}

	pointerUp(x: number, y: number): boolean {

		const node = this.pressed;
		if ( !node ) return false;
		this.releasePress( node, this.hitInteractive( x, y ) === node );
		return true;

	}

	/**
	 * Ends the current press without a press event (pointercancel, input
	 * disabled, a lost pointerup). Release feedback still plays.
	 */
	pointerCancel(): boolean {

		const node = this.pressed;
		if ( !node ) return false;
		this.releasePress( node, false );
		return true;

	}

	private releasePress(node: InternalNode, inside: boolean): void {

		this.pressed = undefined;
		this.hovered = undefined;
		setPressVisual( node.block, false );
		node.descriptor.events?.pressEnd?.( this.interactionEvent( node ) );
		const interaction = this.pressInteraction;
		if ( interaction?.node === node ) {

			interaction.released = true;
			interaction.inside = inside;
			const animation = node.descriptor.animation;
			interaction.deadline = nowSeconds() + PRESS_SETTLE_GRACE +
				( interaction.completed ? 0 : animationSeconds( animation?.press ) ) + animationSeconds( animation?.release );
			if ( interaction.completed ) this.finishPressInteraction( interaction );

		} else if ( inside ) this.dispatchPress( node );

	}

	/** Drops the held press silently: its node is being disabled. */
	private abandonPress(): void {

		const node = this.pressed;
		this.pressed = undefined;
		if ( node ) setPressVisual( node.block, false );
		if ( this.pressInteraction?.node === node ) this.pressInteraction = undefined;

	}

}
