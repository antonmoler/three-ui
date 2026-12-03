import {
	OrthographicCamera,
	Scene,
	type TextureLoader,
	type WebGLRenderer,
} from 'three';
import UpdateManager from '../components/core/UpdateManager.js';
import { UIRoot } from './UIRoot.js';
import { UIElementController, UIIdleController, type UIIdleOptions } from './UIElementController.js';
import type {
	UIAnimationPhase,
	UIAnimationPlaybackOptions,
	UIImage,
	UIKey,
	UINode,
	UIRuntimeNode,
	UIViewport,
} from './types.js';

export interface UIRuntimeMountOptions {
	/** Renderer whose canvas receives input and whose overlay pass renders the UI. */
	renderer: WebGLRenderer;
	/** Reference design width used to scale numeric dimensions. Defaults to `390`. */
	designWidth?: number;
	/** Reference design height used to scale numeric dimensions. Defaults to `844`. */
	designHeight?: number;
	/** Optional shared loader, for example one connected to the playable's LoadingManager. */
	textureLoader?: TextureLoader;
}

interface CanvasRect { left: number; top: number; width: number; height: number }

/** A stable project-level UI handle. It owns the overlay scene, camera, input and responsive layout. */
export class UIRuntime {

	/** Dedicated Three.js scene containing only UI objects. */
	readonly scene = new Scene();
	/** Responsive orthographic camera used for the UI overlay pass. */
	readonly camera = new OrthographicCamera();
	/** Low-level declarative tree controller. */
	readonly root: UIRoot;
	private renderer?: WebGLRenderer;
	private canvas?: HTMLCanvasElement;
	private resizeObserver?: ResizeObserver;
	private resizeFrame?: number;
	private mounted = false;
	private mounting = false;
	private lifecycle = 0;
	private designWidth = 390;
	private designHeight = 844;
	private currentViewport: UIViewport = { w: 0, h: 0, s: 1 };
	private lastFrameTime?: number;
	private readonly elements = new Map<string, UIElementController>();
	private readonly trackedElements = new Set<UIElementController>();
	private readonly idleControllers = new Set<UIIdleController>();
	private readonly activityListeners = new Set<() => void>();
	/** False: pointer input is ignored (see setInputEnabled). */
	private inputEnabled = true;
	/** Pointer that owns the current UI press; other pointers are ignored until it ends. */
	private activePointer: number | null = null;
	/** Canvas client rect, refreshed on resize and pointerdown (not on every move). */
	private canvasRect?: CanvasRect;
	private readonly pointer = { x: 0, y: 0 };
	private pointerPosition(event: PointerEvent, refresh: boolean): { x: number; y: number } {

		if ( refresh || !this.canvasRect ) this.canvasRect = this.canvas!.getBoundingClientRect();
		const rect = this.canvasRect;
		this.pointer.x = event.clientX - rect.left - rect.width / 2;
		this.pointer.y = -( event.clientY - rect.top - rect.height / 2 );
		return this.pointer;

	}
	private isActivePointer(event: PointerEvent): boolean {

		return this.activePointer !== null && ( event.pointerId ?? -1 ) === this.activePointer;

	}
	private readonly pointerDown = (event: PointerEvent): void => {

		if ( !this.canvas || !this.inputEnabled ) return;
		this.notifyActivity();
		// Only the main mouse button presses UI. While one pointer holds a UI
		// press, other fingers are left to the game (e.g. the joystick thumb).
		if ( event.button > 0 || this.activePointer !== null ) return;
		const point = this.pointerPosition( event, true );
		if ( this.root.pointerDown( point.x, point.y ) ) {

			event.preventDefault();
			event.stopImmediatePropagation();
			if ( this.root.isPressing ) {

				this.activePointer = event.pointerId ?? -1;
				// Keep receiving this pointer's up/cancel even outside the canvas.
				try { this.canvas.setPointerCapture?.( event.pointerId ); } catch { /* pointer already gone */ }

			}

		}

	};
	private readonly pointerUp = (event: PointerEvent): void => {

		if ( !this.canvas || !this.inputEnabled || !this.isActivePointer( event ) ) return;
		this.activePointer = null;
		this.notifyActivity();
		const point = this.pointerPosition( event, false );
		if ( this.root.pointerUp( point.x, point.y ) ) {

			event.preventDefault();
			event.stopImmediatePropagation();

		}

	};
	private readonly pointerCancel = (event: PointerEvent): void => {

		if ( !this.canvas || !this.isActivePointer( event ) ) return;
		this.activePointer = null;
		// A cancelled gesture releases the button but never commits a press.
		if ( this.root.pointerCancel() ) event.stopImmediatePropagation();

	};
	private readonly pointerMove = (event: PointerEvent): void => {

		if ( !this.canvas || !this.inputEnabled ) return;
		// Touch has no hover; mouse hover only matters when a node listens for it.
		if ( !this.root.hasHoverHandlers || ( event.pointerType === 'touch' && this.activePointer === null ) ) return;
		// Never swallowed: drags (joystick, camera pan) keep their moves over the HUD.
		const point = this.pointerPosition( event, false );
		this.root.pointerMove( point.x, point.y );

	};
	private readonly pointerLeave = (): void => {

		this.root.pointerMove( Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY );

	};
	private readonly handleKeyDown = (event: KeyboardEvent): void => {

		const target = event.target;
		if ( target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement || ( target instanceof HTMLElement && target.isContentEditable ) ) return;
		this.notifyActivity();
		if ( this.root.keyDown( event.key ) ) event.preventDefault();

	};
	private readonly scheduleResize = (): void => {

		if ( !this.mounted || !this.renderer || this.resizeFrame !== undefined ) return;
		this.resizeFrame = requestAnimationFrame( () => {

			this.resizeFrame = undefined;
			if ( this.mounted && this.renderer ) this.resize( this.readViewport() );

		} );

	};

	constructor(readonly layout: UINode) {

		this.root = new UIRoot( layout );

	}

	/** Loads assets, builds the UI tree, and attaches resize and pointer input to the renderer canvas. */
	async mount(options: UIRuntimeMountOptions): Promise<void> {

		if ( this.mounted || this.mounting ) throw new Error( 'UI runtime is already mounted or mounting' );
		const lifecycle = ++this.lifecycle;
		this.mounting = true;
		this.renderer = options.renderer;
		this.designWidth = options.designWidth ?? this.designWidth;
		this.designHeight = options.designHeight ?? this.designHeight;

		const canvas = options.renderer.domElement;
		try {

			const initial = this.readViewport();
			await this.root.mount( this.scene, { viewport: initial, textureLoader: options.textureLoader } );
			if ( lifecycle !== this.lifecycle ) return;
			this.resize( initial );
			this.canvas = canvas;
			this.mounted = true;
			this.lastFrameTime = undefined;
			this.attachInput();

		} catch ( error ) {

			if ( lifecycle !== this.lifecycle ) return;
			this.detachInput();
			this.root.destroy();
			this.renderer = undefined;
			this.mounted = false;
			throw error;

		} finally {

			if ( lifecycle === this.lifecycle ) this.mounting = false;

		}

	}

	private attachInput(): void {

		if ( !this.canvas ) return;
		this.canvas.addEventListener( 'pointerdown', this.pointerDown );
		this.canvas.addEventListener( 'pointerup', this.pointerUp );
		this.canvas.addEventListener( 'pointercancel', this.pointerCancel );
		this.canvas.addEventListener( 'pointermove', this.pointerMove );
		this.canvas.addEventListener( 'pointerleave', this.pointerLeave );
		if ( typeof window !== 'undefined' ) window.addEventListener( 'keydown', this.handleKeyDown );
		if ( typeof ResizeObserver !== 'undefined' ) {

			this.resizeObserver = new ResizeObserver( this.scheduleResize );
			this.resizeObserver.observe( this.canvas );

		}

	}

	private detachInput(): void {

		this.resizeObserver?.disconnect();
		this.resizeObserver = undefined;
		if ( this.resizeFrame !== undefined ) cancelAnimationFrame( this.resizeFrame );
		this.resizeFrame = undefined;
		if ( this.canvas ) {

			this.canvas.removeEventListener( 'pointerdown', this.pointerDown );
			this.canvas.removeEventListener( 'pointerup', this.pointerUp );
			this.canvas.removeEventListener( 'pointercancel', this.pointerCancel );
			this.canvas.removeEventListener( 'pointermove', this.pointerMove );
			this.canvas.removeEventListener( 'pointerleave', this.pointerLeave );

		}
		if ( typeof window !== 'undefined' ) window.removeEventListener( 'keydown', this.handleKeyDown );
		this.canvas = undefined;
		this.canvasRect = undefined;
		this.activePointer = null;

	}

	private readViewport(): UIViewport {

		if ( !this.renderer ) throw new Error( 'Mount UI before reading its viewport' );
		const rect = this.renderer.domElement.getBoundingClientRect();
		const w = rect.width || window.innerWidth;
		const h = rect.height || window.innerHeight;
		return { w, h, s: Math.min( w / this.designWidth, h / this.designHeight ) };

	}

	/**
	 * Turn pointer input off / back on. While off the UI neither reacts to nor
	 * swallows pointer events — they all reach whatever else listens on the
	 * canvas (e.g. a dev tool that owns it for a while). Hover is cleared.
	 */
	setInputEnabled(enabled: boolean): void {

		this.inputEnabled = enabled;
		if ( enabled ) return;
		this.root.pointerMove( Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY );
		// Its pointerup will be ignored while disabled: end the held press now.
		this.activePointer = null;
		this.root.pointerCancel();

	}

	/** Immediately re-reads the renderer canvas and reapplies responsive layout. */
	refreshLayout(): void {

		if ( !this.mounted || !this.renderer ) return;
		this.resize( this.readViewport() );

	}

	private resize(viewport: UIViewport): void {

		this.currentViewport = viewport;
		this.canvasRect = undefined;
		this.camera.left = -viewport.w / 2;
		this.camera.right = viewport.w / 2;
		this.camera.top = viewport.h / 2;
		this.camera.bottom = -viewport.h / 2;
		this.camera.near = -1;
		this.camera.far = 1;
		this.camera.updateProjectionMatrix();
		this.root.resize( viewport );
		// Responsive layout rebuilds descriptor positions. Re-apply persistent
		// element attachments immediately so badges/tooltips never spend one
		// frame at their stale declarative position after an orientation change.
		for ( const element of this.trackedElements ) element.updateAttachment();

	}

	/** Updates mesh UI and renders it over the already-rendered world scene. */
	render(): void {

		if ( !this.renderer ) throw new Error( 'Mount UI before rendering it' );
		const time = performance.now() * 0.001;
		const delta = this.lastFrameTime === undefined ? 0 : time - this.lastFrameTime;
		this.lastFrameTime = time;
		for ( const element of this.trackedElements ) element.updateAttachment();
		this.root.updateComponents( { delta, time, viewport: this.currentViewport } );
		this.root.updateShaders( time );
		UpdateManager.update();
		this.renderer.clearDepth();
		this.renderer.render( this.scene, this.camera );

	}

	/** Makes a node visible and starts its explicit `enter` animation, if declared. */
	show(id: string): void { this.root.show( id ); }
	/** Starts the explicit `exit` animation and hides the node when it finishes. */
	hide(id: string): void { this.root.hide( id ); }
	/** Enables a component subtree and starts its explicit `enter` animation. */
	activate(id: string): void { this.root.activate( id ); }
	/** Disables input immediately, exits, then stops and removes a subtree from rendering. */
	deactivate(id: string): void { this.root.deactivate( id ); }

	/** Starts a named animation such as `enter`, `press`, `click`, or a custom name. */
	animate(id: string, name: UIAnimationPhase, options?: UIAnimationPlaybackOptions): void {

		if ( !this.root.animate( id, name, options ) ) throw new Error( `Unknown animation "${ name }" for UI node "${ id }"` );

	}

	/** Restarts a named shader with its local time set to zero. */
	playShader(id: string, name: string): void { this.root.playShader( id, name ); }
	/** Pauses a named shader at its current local time. */
	pauseShader(id: string, name: string): void { this.root.pauseShader( id, name ); }
	/** Continues a paused named shader. */
	resumeShader(id: string, name: string): void { this.root.resumeShader( id, name ); }
	/** Stops and resets a named shader. */
	stopShader(id: string, name: string): void { this.root.stopShader( id, name ); }
	/** Changes a named progress shader without rebuilding the component. */
	setShaderProgress(id: string, name: string, value: number): void { this.root.setShaderProgress( id, name, value ); }
	/** Starts emission or playback on a dynamic effect node such as `Particles`. */
	playEffect(id: string): void { this.root.playEffect( id ); }
	/** Stops a dynamic effect. Pass `true` to remove already emitted visuals immediately. */
	stopEffect(id: string, clear = false): void { this.root.stopEffect( id, clear ); }

	/** Replaces a node image with a URL or Three.js texture. */
	setImage(id: string, image: UIImage): void { this.root.setImage( id, image ); }
	/** Instantly switches to an image preloaded through the node's `variants` property. */
	setVariant(id: string, variant: string): void { this.root.setVariant( id, variant ); }
	/** Replaces the content of a registered text component. */
	setText(id: string, text: string): void { this.root.setText( id, text ); }
	/**
	 * Merges `patch` into a node's own `style` and reflows the tree
	 * immediately. For updating a value a caller computed against the real
	 * screen at build time (e.g. a width clamped to `getViewport()` at the
	 * time the node was first described) — `resize()`'s own automatic
	 * relayout (see the ResizeObserver wired in `attachInput()`) re-resolves
	 * every node's style against the new viewport, but can't change what
	 * that style VALUE was in the first place, since the node's descriptor
	 * is otherwise fixed at mount time.
	 */
	setStyle(id: string, patch: Partial<UINode['style']>): void { this.root.setStyle( id, patch ); }
	/** Registers game logic for a completed click without embedding it in the layout. */
	onPress(id: string, handler: () => void): void { this.root.onPress( id, handler ); }
	/** Selects one node for arrow-key navigation and Enter confirmation. */
	focus(id: string): void { this.root.focus( id ); }
	/** Clears the current keyboard selection. */
	clearFocus(): void { this.root.clearFocus(); }
	/** Dispatches a key manually, useful for native wrappers and tests. */
	keyDown(key: UIKey): boolean { return this.root.keyDown( key ); }
	/** Returns the mounted node and its underlying Block, or `undefined` when absent. */
	get(id: string): UIRuntimeNode | undefined { return this.root.find( id ); }

	/** Current responsive viewport in CSS pixels. */
	get viewport(): UIViewport { return this.currentViewport; }

	/** Returns a stable controller for any mounted UI node. */
	element(id: string): UIElementController {

		if ( !this.root.find( id ) ) throw new Error( `Unknown UI node "${ id }"` );
		let element = this.elements.get( id );
		if ( !element ) {

			element = new UIElementController( this, id );
			this.elements.set( id, element );

		}
		return element;

	}

	/** Creates an activity timer shared by the runtime's existing input listeners. */
	idle(options: UIIdleOptions): UIIdleController {

		const controller = new UIIdleController( this, options );
		this.idleControllers.add( controller );
		return controller;

	}

	/** Resets every idle timer, useful when activity comes from outside the UI canvas. */
	activity(): void { this.notifyActivity(); }

	/** @internal */
	trackElement(element: UIElementController): void { this.trackedElements.add( element ); }
	/** @internal */
	untrackElement(element: UIElementController): void { this.trackedElements.delete( element ); }
	/** @internal */
	addActivityListener(listener: () => void): void { this.activityListeners.add( listener ); }
	/** @internal */
	removeActivityListener(listener: () => void): void { this.activityListeners.delete( listener ); }
	/** @internal */
	unregisterIdleController(controller: UIIdleController): void { this.idleControllers.delete( controller ); }

	private notifyActivity(): void {

		for ( const listener of this.activityListeners ) listener();

	}

	/** Detaches all browser input/resize hooks and releases every resource owned by this UI tree. Safe to call more than once. */
	dispose(): void {

		++this.lifecycle;
		for ( const idle of this.idleControllers ) idle.dispose();
		this.idleControllers.clear();
		for ( const element of this.elements.values() ) element.dispose();
		this.elements.clear();
		this.trackedElements.clear();
		this.activityListeners.clear();
		this.detachInput();
		this.root.destroy();
		this.renderer = undefined;
		this.lastFrameTime = undefined;
		this.mounted = false;
		this.mounting = false;

	}

}

/** Creates a stable UI handle that can be exported and imported by any project module. */
export function defineUI(layout: UINode): UIRuntime {

	return new UIRuntime( layout );

}
