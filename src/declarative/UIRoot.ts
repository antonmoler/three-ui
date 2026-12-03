import { LinearFilter, TextureLoader, type Scene, type Texture } from 'three';
import UpdateManager from '../components/core/UpdateManager.js';
import type { BackgroundShader } from '../components/core/MeshUIComponent.js';
import { getUIComponentFactory, loadUIComponents } from './registry.js';
import { GsapUIAnimationDriver } from './gsapDriver.js';
import {
	componentLifecycle, disableDepth, imageSize, isAtlasImage, RENDER_ORDER_STRIDE, sameText, subtree, transformOrigin,
	type InternalNode, type ResolvedImage,
} from './root/node.js';
import { backgroundFactor } from './root/style.js';
import { backgroundShaderStack } from './root/shaders.js';
import { applyGroupOpacity } from './root/groupOpacity.js';
import { UILayout } from './root/layout.js';
import { UIInput } from './root/input.js';
import type {
	MountedUI,
	UIAnimationContext,
	UIAnimationDriver,
	UIAnimationPlaybackOptions,
	UIAnimationPhase,
	UIComponentFrame,
	UIElement,
	UIImage,
	UIKey,
	UIMountOptions,
	UINode,
	UIRuntimeNode,
	UIText,
	UIViewport,
} from './types.js';

export class UIRoot implements MountedUI {

	private scene?: Scene;
	private root?: InternalNode;
	private viewport?: UIViewport;
	private textureLoader?: TextureLoader;
	/** Caller-supplied driver, or the GSAP driver created on first use. */
	private animationDriver?: UIAnimationDriver;
	private ownsAnimationDriver = false;
	private readonly nodes: InternalNode[] = [];
	private readonly dynamicNodes: InternalNode[] = [];
	private readonly shaderNodes: InternalNode[] = [];
	private readonly byId = new Map<string, InternalNode>();
	private readonly ownedTextures = new Set<Texture>();
	private readonly textureCache = new Map<string, Promise<Texture>>();
	private readonly enteredNodes = new Set<InternalNode>();
	private readonly disabledNodes = new Set<InternalNode>();
	private readonly exitFinalizers = new Map<InternalNode, () => void>();
	private readonly elements = new WeakMap<InternalNode, UIElement>();
	private lifecycle = 0;
	private readonly layout: UILayout;
	private readonly input: UIInput;

	constructor(readonly descriptor: UINode) {

		const root = this;
		this.layout = new UILayout( {
			get root() { return root.root; },
			get viewport() { return root.viewport; },
			clip: () => { this.clipping = true; },
		} );
		this.input = new UIInput( {
			ui: this,
			get nodes() { return root.nodes; },
			get disabledNodes() { return root.disabledNodes; },
			get root() { return root.root; },
			get viewport() { return root.viewport; },
			get driver() { return root.driver; },
			animationContext: node => this.animationContext( node ),
			element: node => this.element( node ),
			find: id => this.byId.get( id ),
		} );

	}

	private get driver(): UIAnimationDriver {

		if ( !this.animationDriver ) {

			this.animationDriver = new GsapUIAnimationDriver();
			this.ownsAnimationDriver = true;

		}
		return this.animationDriver;

	}

	/** True when some node reacts to pointerEnter/pointerLeave, so hover needs hit-testing. */
	get hasHoverHandlers(): boolean { return this.input.hasHoverHandlers; }

	/** Some node's style has had overflow: 'hidden': the renderer must clip (UIRuntime turns it on). */
	clipping = false;

	/** True while a pointer press that started on a UI node is held. */
	get isPressing(): boolean { return this.input.isPressing; }

	onPress(id: string, handler: () => void): void { this.input.onPress( id, handler ); }

	clearFocus(): void { this.input.clearFocus(); }

	keyDown(key: UIKey): boolean { return this.input.keyDown( key ); }

	pointerMove(x: number, y: number): boolean { return this.input.pointerMove( x, y ); }

	pointerDown(x: number, y: number): boolean { return this.input.pointerDown( x, y ); }

	pointerUp(x: number, y: number): boolean { return this.input.pointerUp( x, y ); }

	/**
	 * Ends the current press without a press event (pointercancel, input
	 * disabled, a lost pointerup). Release feedback still plays.
	 */
	pointerCancel(): boolean { return this.input.pointerCancel(); }

	async mount(scene: Scene, options: UIMountOptions): Promise<this> {

		if ( this.root ) throw new Error( 'Declarative UI is already mounted' );
		const lifecycle = ++this.lifecycle;
		this.scene = scene;
		this.textureLoader = options.textureLoader ?? this.textureLoader;
		if ( options.animationDriver && options.animationDriver !== this.animationDriver ) {

			if ( this.ownsAnimationDriver ) this.animationDriver?.dispose?.();
			this.animationDriver = options.animationDriver;
			this.ownsAnimationDriver = false;

		}
		// Lazily bundled built-ins (e.g. Particles) used by this layout; synchronous when none.
		const pendingTypes = loadUIComponents( this.descriptor );
		if ( pendingTypes ) {

			await pendingTypes;
			if ( lifecycle !== this.lifecycle ) return this;

		}
		const loads: Promise<void>[] = [];
		this.root = this.build( this.descriptor, null, loads, lifecycle );
		this.input.sort();
		scene.add( this.root.block );
		try {

			await Promise.all( loads );
			if ( lifecycle !== this.lifecycle ) return this;

		} catch ( error ) {

			this.destroy();
			throw error;

		}
		this.resize( options.viewport );
		return this;

	}

	private build(descriptor: UINode, parent: InternalNode | null, loads: Promise<void>[], lifecycle: number): InternalNode {

		const order = this.nodes.length;
		const ownZIndex = descriptor.style?.zIndex;
		if ( ownZIndex !== undefined && ( !Number.isFinite( ownZIndex ) || !Number.isInteger( ownZIndex ) ) ) {

			throw new RangeError( `UI zIndex must be a finite integer: ${ ownZIndex }` );

		}
		const stackZ = ownZIndex ?? parent?.stackZ ?? 0;
		const block = getUIComponentFactory( descriptor.type )( { descriptor } );
		const renderOrder = stackZ * RENDER_ORDER_STRIDE + order;
		block.userData.uiRenderOrder = renderOrder;
		block.frame.renderOrder = renderOrder;
		disableDepth( block.frame.material );
		componentLifecycle( block ).onUIRenderOrder?.( renderOrder );
		const node: InternalNode = {
			order,
			stackZ,
			descriptor,
			block,
			parent,
			children: [],
			size: { w: 1, h: 1 },
			baseX: 0,
			baseY: 0,
			variantTextures: new Map(),
			imageRequest: 0,
			resolvedStyle: descriptor.style ?? {},
			textured: false,
			...( descriptor.text !== undefined ? { currentText: descriptor.text } : {} ),
		};
		if ( descriptor.shader ) {

			block.set( { backgroundShader: backgroundShaderStack( descriptor.shader, () => node.size ) } );
			this.shaderNodes.push( node );

		}
		this.nodes.push( node );
		if ( componentLifecycle( block ).onUIFrame ) this.dynamicNodes.push( node );
		this.input.register( node );
		if ( descriptor.id ) {

			if ( this.byId.has( descriptor.id ) ) throw new Error( `Duplicate declarative UI id: ${ descriptor.id }` );
			this.byId.set( descriptor.id, node );

		}
		if ( descriptor.style?.position === 'absolute' ) block.autoLayout = false;
		if ( parent?.descriptor.style?.display === 'grid' && descriptor.style?.position !== 'absolute' ) block.autoLayout = false;
		block.visible = descriptor.visible ?? true;
		if ( descriptor.image ) loads.push( this.applyImage( node, descriptor.image, lifecycle ) );
		for ( const [ name, image ] of Object.entries( descriptor.variants ?? {} ) ) {

			loads.push( this.resolveImage( image, lifecycle ).then( resolved => {

				if ( lifecycle === this.lifecycle ) node.variantTextures.set( name, resolved );

			} ) );

		}

		for ( const childDescriptor of descriptor.children ?? [] ) {

			const child = this.build( childDescriptor, node, loads, lifecycle );
			node.children.push( child );
			block.add( child.block );

		}
		return node;

	}

	private async resolveImage(image: UIImage, lifecycle: number = this.lifecycle): Promise<ResolvedImage> {

		if ( typeof image === 'string' ) return { texture: await this.loadTexture( image, lifecycle ), uv: [ 0, 0, 1, 1 ] };
		if ( isAtlasImage( image ) ) return { texture: await this.loadTexture( image.src, lifecycle ), width: image.width, height: image.height, uv: image.uv };
		return { texture: image, uv: [ 0, 0, 1, 1 ] };

	}

	private applyTexture(node: InternalNode, resolved: ResolvedImage): void {

		const { texture, uv } = resolved;
		const dimensions = resolved.width && resolved.height ?
			{ w: resolved.width, h: resolved.height, aspect: resolved.width / resolved.height } : imageSize( texture );
		node.imageAspect = dimensions?.aspect;
		const style = node.resolvedStyle;
		node.block.set( {
			backgroundTexture: texture,
			backgroundUV: uv,
			// Only the first texture sets opacity: a later swap (setImage/setVariant)
			// must not snap an in-flight fade back to the style value.
			...( node.textured ? {} : { backgroundOpacity: style.opacity ?? 1 } ),
			backgroundSize: style.imageSlice !== undefined ? 'slice' : style.imageFit ?? 'stretch',
		} );
		node.textured = true;

	}

	private async applyImage(node: InternalNode, image: UIImage, lifecycle: number = this.lifecycle): Promise<void> {

		const resolved = await this.resolveImage( image, lifecycle );
		if ( lifecycle === this.lifecycle ) this.applyTexture( node, resolved );

	}

	private loadTexture(url: string, lifecycle: number): Promise<Texture> {

		const cached = this.textureCache.get( url );
		if ( cached ) return cached;
		this.textureLoader ??= new TextureLoader();
		const loading = new Promise<Texture>( ( resolveTexture, reject ) => {

			this.textureLoader!.load( url, texture => {

				texture.minFilter = LinearFilter;
				if ( lifecycle === this.lifecycle ) this.ownedTextures.add( texture );
				else texture.dispose();
				resolveTexture( texture );

			}, undefined, error => {

				// A failed URL must be retryable, not a permanently cached rejection.
				if ( this.textureCache.get( url ) === loading ) this.textureCache.delete( url );
				reject( error );

			} );

		} );
		this.textureCache.set( url, loading );
		return loading;

	}

	resize(viewport: UIViewport): void {

		if ( !this.root ) throw new Error( 'Mount the declarative UI before resizing it' );
		if ( viewport.w <= 0 || viewport.h <= 0 || viewport.s <= 0 ) throw new RangeError( 'Viewport values must be positive' );
		if ( this.viewport?.w === viewport.w && this.viewport.h === viewport.h && this.viewport.s === viewport.s ) return;
		this.viewport = viewport;
		// Pending hide/deactivate transitions target the old layout: finish them
		// now, otherwise an input-disabled subtree can stay frozen on screen.
		for ( const [ node, finish ] of [ ...this.exitFinalizers ] ) {

			this.driver.stop( node.block );
			finish();

		}
		this.relayout( true );

	}

	/**
	 * Lays the tree out again, or (`from`) one node's subtree: a node's size and place come from its
	 * own style and its parent's (or, sized by its content, its children's, which are inside it).
	 * Animations keep playing: each node's offset from its layout base is carried over to the new
	 * base, and running tweens (idle loops, timelines, onComplete callbacks) go on.
	 */
	private relayout(resized: boolean, from?: InternalNode): void {

		const viewport = this.viewport!;
		const start = from?.basis ? from : this.root!;
		const nodes = start === this.root ? this.nodes : subtree( start );
		const offsets = new Float64Array( nodes.length * 2 );
		for ( let i = 0; i < nodes.length; i++ ) {

			const node = nodes[ i ]!;
			const position = node.block.position;
			offsets[ i * 2 ] = position.x - node.baseX;
			offsets[ i * 2 + 1 ] = position.y - node.baseY;
			// Lay out from the bare base, so nodes the layout does not move keep it.
			position.x = node.baseX;
			position.y = node.baseY;

		}
		this.layout.layout( start, start === this.root ? { w: viewport.w, h: viewport.h, s: viewport.s } : start.basis! );
		UpdateManager.update();
		for ( let i = 0; i < nodes.length; i++ ) {

			const node = nodes[ i ]!;
			const position = node.block.position;
			node.baseX = position.x;
			node.baseY = position.y;
			position.x += offsets[ i * 2 ]!;
			position.y += offsets[ i * 2 + 1 ]!;
			this.animationDriver?.rebase?.( this.animationContext( node ) );
			if ( resized ) componentLifecycle( node.block ).onUIResize?.( node.size, viewport );
			// Layout re-applies style opacity; restore the entered state on top.
			if ( this.enteredNodes.has( node ) && node.descriptor.animation?.enter ) {

				this.driver.apply( this.animationContext( node ), node.descriptor.animation.enter.to );

			}

		}

	}

	/** groupOpacity, down the tree: see applyGroupOpacity. Run before each render. */
	applyGroupOpacity(): void {

		applyGroupOpacity( this.nodes );

	}

	/** Advances dynamic registered components without adding a second animation loop. */
	updateComponents(frame: UIComponentFrame): void {

		for ( const node of this.dynamicNodes ) {

			let visible = true;
			for ( let current: InternalNode | null = node; current; current = current.parent ) {

				if ( !current.block.visible ) {

					visible = false;
					break;

				}

			}
			if ( visible ) componentLifecycle( node.block ).onUIFrame?.( frame );

		}

	}

	/** Starts a dynamic effect component such as `Particles`. */
	playEffect(id: string): void {

		const node = this.requireNode( id );
		const play = componentLifecycle( node.block ).onUIPlay;
		if ( !play ) throw new TypeError( `UI node "${ id }" is not a playable effect` );
		play.call( node.block );

	}

	/** Stops a dynamic effect and optionally clears already emitted visuals. */
	stopEffect(id: string, clear = false): void {

		const node = this.requireNode( id );
		const stop = componentLifecycle( node.block ).onUIStop;
		if ( !stop ) throw new TypeError( `UI node "${ id }" is not a playable effect` );
		stop.call( node.block, clear );

	}

	updateShaders(timeSeconds: number): void {

		for ( const node of this.shaderNodes ) {

			if ( this.input.isVisible( node ) ) node.block.updateBackgroundShaderTime( timeSeconds );

		}

	}

	/** Index of the named shader in the node's stack; throws when absent. */
	private nodeShaderIndex(node: InternalNode, name: string): { shader: BackgroundShader; index: number } {

		const configured = node.block.getBackgroundShader();
		const shaders = configured ? ( Array.isArray( configured ) ? configured : [ configured ] ) : [];
		const index = shaders.findIndex( candidate => candidate.playback.name === name );
		if ( index < 0 ) throw new Error( `Unknown shader "${ name }" for UI node "${ node.descriptor.id ?? node.descriptor.type }"` );
		return { shader: shaders[ index ]!, index };

	}

	private requireShader(id: string, name: string): BackgroundShader {

		return this.nodeShaderIndex( this.requireNode( id ), name ).shader;

	}

	playShader(id: string, name: string): void {

		this.playNodeShader( this.requireNode( id ), name );

	}

	private playNodeShader(node: InternalNode, name: string): void {

		const playback = this.nodeShaderIndex( node, name ).shader.playback;
		playback.active = true;
		playback.paused = false;
		playback.startedAt = undefined;
		playback.elapsed = 0;

	}

	private stopNodeShader(node: InternalNode, name: string): void {

		const playback = this.nodeShaderIndex( node, name ).shader.playback;
		playback.active = false;
		playback.paused = false;
		playback.startedAt = undefined;
		playback.elapsed = 0;

	}

	pauseShader(id: string, name: string): void {

		const playback = this.requireShader( id, name ).playback;
		if ( playback.active ) playback.paused = true;

	}

	resumeShader(id: string, name: string): void {

		const playback = this.requireShader( id, name ).playback;
		if ( !playback.active ) return;
		playback.paused = false;
		playback.startedAt = undefined;

	}

	stopShader(id: string, name: string): void {

		this.stopNodeShader( this.requireNode( id ), name );

	}

	setShaderProgress(id: string, name: string, value: number): void {

		this.setNodeShaderProgress( this.requireNode( id ), name, value );

	}

	private setNodeShaderProgress(node: InternalNode, name: string, value: number): void {

		const { shader, index } = this.nodeShaderIndex( node, name );
		if ( shader.type !== 'progress' ) throw new TypeError( `UI shader "${ name }" is not a progress shader` );
		shader.value = Math.min( 1, Math.max( 0, value ) );
		const uniforms = node.block.backgroundEffectUniforms[ index ];
		if ( uniforms ) uniforms.value.value = shader.value;

	}

	private animationContext(node: InternalNode): UIAnimationContext {

		return {
			block: node.block,
			size: node.size,
			baseX: node.baseX,
			baseY: node.baseY,
			transformOrigin: transformOrigin( node.resolvedStyle.transformOrigin ),
			backgroundOpacity: backgroundFactor( node, node.resolvedStyle ),
		};

	}

	private play(phase: 'enter' | 'exit' | 'idle' | 'press'): void {

		for ( const node of this.nodes ) {

			const animation = node.descriptor.animation?.[ phase ];
			if ( animation ) this.driver.play( this.animationContext( node ), animation );

		}

	}

	animate(id: string, phase: UIAnimationPhase, options?: UIAnimationPlaybackOptions): boolean {

		const node = this.byId.get( id );
		return node ? this.animateNode( node, phase, options ) : false;

	}

	private animateNode(node: InternalNode, phase: UIAnimationPhase, options?: UIAnimationPlaybackOptions): boolean {

		const animation = node.descriptor.animation?.[ phase ];
		if ( !animation ) return false;
		if ( phase === 'enter' ) this.enteredNodes.add( node );
		if ( phase === 'exit' ) this.enteredNodes.delete( node );
		this.driver.play( this.animationContext( node ), animation, options );
		return true;

	}

	show(id: string): void { this.showNode( this.requireNode( id ) ); }

	hide(id: string): void { this.hideNode( this.requireNode( id ) ); }

	private showNode(node: InternalNode): void {

		this.cancelExit( node );
		node.block.visible = true;
		if ( !this.animateNode( node, 'enter' ) ) this.enteredNodes.add( node );

	}

	private hideNode(node: InternalNode): void {

		this.enteredNodes.delete( node );
		const finish = this.trackExit( node, () => { node.block.visible = false; } );
		// An interrupted exit (another animation, resize) still hides the node.
		if ( !this.animateNode( node, 'exit', { onComplete: finish, onInterrupt: finish } ) ) finish();

	}

	private cancelExit(node: InternalNode): void {

		if ( !this.exitFinalizers.delete( node ) ) return;
		this.driver.stop( node.block );

	}

	private trackExit(node: InternalNode, complete: () => void): () => void {

		this.cancelExit( node );
		let pending = true;
		const finish = (): void => {

			if ( !pending || this.exitFinalizers.get( node ) !== finish ) return;
			pending = false;
			this.exitFinalizers.delete( node );
			complete();

		};
		this.exitFinalizers.set( node, finish );
		return finish;

	}

	private visit(node: InternalNode, callback: (current: InternalNode) => void): void {

		callback( node );
		for ( const child of node.children ) this.visit( child, callback );

	}

	activate(id: string): void {

		const node = this.requireNode( id );
		// Mid-exit nodes are still visible; activating must cancel that exit.
		if ( node.block.visible && !this.disabledNodes.has( node ) && !this.exitFinalizers.has( node ) ) return;
		this.cancelExit( node );
		this.disabledNodes.delete( node );
		node.block.visible = true;
		if ( !this.animateNode( node, 'enter' ) ) this.enteredNodes.add( node );

	}

	deactivate(id: string): void {

		const node = this.requireNode( id );
		if ( this.disabledNodes.has( node ) && this.exitFinalizers.has( node ) ) return;
		// Its focus, and a press held inside it (abandoned: no press event).
		this.input.disable( node );
		this.disabledNodes.add( node );
		this.visit( node, current => this.driver.stop( current.block ) );
		const finish = this.trackExit( node, () => {

			this.visit( node, current => this.driver.stop( current.block ) );
			node.block.visible = false;

		} );
		if ( !this.animateNode( node, 'exit', { onComplete: finish, onInterrupt: finish } ) ) finish();

	}

	setImage(id: string, image: UIImage): void {

		this.setNodeImage( this.requireNode( id ), image );

	}

	/** Where a node sits before any animation offsets it (what setRuntimePosition sets). */
	getRuntimePosition(id: string): { x: number; y: number } {

		const node = this.requireNode( id );
		return { x: node.baseX, y: node.baseY };

	}

	/**
	 * Sets an element's local position and makes it the base for later named animations. It stays
	 * there through relayouts, out of its parent's flex flow, till clearRuntimePosition.
	 */
	setRuntimePosition(id: string, x: number, y: number): void {

		const node = this.requireNode( id );
		node.runtimePosition = { x, y };
		node.block.autoLayout = false;
		// Moves the node's base and keeps whatever an animation has it offset by: an x/y tween, or the
		// shift that scales and turns it about its transformOrigin (lost here, a word shrinking while it
		// flies would shrink toward its block's own centre, then drift as each tick undid the last).
		node.block.position.x = x + node.block.position.x - node.baseX;
		node.block.position.y = y + node.block.position.y - node.baseY;
		node.baseX = x;
		node.baseY = y;

	}

	/** Gives an element placed by code (setRuntimePosition) back to its style's layout. */
	clearRuntimePosition(id: string): void {

		const node = this.requireNode( id );
		if ( !node.runtimePosition ) return;
		node.runtimePosition = undefined;
		// Its parent's: back in a flow, its siblings make room.
		this.relayout( false, node.parent ?? undefined );

	}

	/**
	 * Merges `patch` into a node's own `style` and lays out its parent's
	 * subtree again (its siblings may move: a size in a flow, a grid cell),
	 * so the change takes effect immediately; nothing else depends on it.
	 *
	 * Needed because `resize()` (fired automatically off the canvas's own
	 * ResizeObserver — see UIRuntime) re-resolves every node's style against
	 * the NEW viewport, but the style VALUES themselves are whatever was
	 * captured once in this node's own descriptor at mount time — a caller
	 * that computed e.g. a `width` from `getViewport()` at build time (to
	 * clamp it against the real screen) has no way to update that captured
	 * figure for the new screen size on its own otherwise, since `descriptor`
	 * is `readonly` at the type level (its top-level binding can't be
	 * swapped) but its nested `style` object is a plain mutable object
	 * underneath — this writes through that, then reflows.
	 *
	 * The parent's basis (what it was laid out in) is kept from the last
	 * layout, so the subtree lays out exactly as a full pass would.
	 */
	setStyle(id: string, patch: Partial<UINode['style']>): void {

		if ( !this.root || !this.viewport ) throw new Error( 'Mount the declarative UI before calling setStyle' );
		const node = this.requireNode( id );
		( node.descriptor as { style?: UINode['style'] } ).style = { ...node.descriptor.style, ...patch };
		this.relayout( false, node.parent ?? undefined );

	}

	private setNodeImage(node: InternalNode, image: UIImage): void {

		const request = ++node.imageRequest;
		const lifecycle = this.lifecycle;
		this.resolveImage( image, lifecycle ).then( resolved => {

			if ( lifecycle !== this.lifecycle || request !== node.imageRequest ) return;
			this.applyTexture( node, resolved );

		}, error => {

			if ( lifecycle === this.lifecycle && request === node.imageRequest ) {

				console.warn( `[three-ui] setImage failed for UI node "${ node.descriptor.id ?? node.descriptor.type }"`, error );

			}

		} );

	}

	setVariant(id: string, variant: string): void {

		this.setNodeVariant( this.requireNode( id ), variant );

	}

	private setNodeVariant(node: InternalNode, variant: string): void {

		const resolved = node.variantTextures.get( variant );
		if ( !resolved ) throw new Error( `Unknown image variant "${ variant }" for UI node "${ node.descriptor.id ?? node.descriptor.type }"` );
		++node.imageRequest;
		this.applyTexture( node, resolved );

	}

	setText(id: string, text: UIText): void {

		this.setNodeText( this.requireNode( id ), text );

	}

	private setNodeText(node: InternalNode, text: UIText): void {

		if ( sameText( node.currentText, text ) ) return;
		node.currentText = typeof text === 'string' ? text : text.map( span => ( { ...span } ) );
		if ( typeof text === 'string' ) node.block.set( { content: text } );
		else this.layout.applySpans( node, node.basis ?? this.viewport! );

	}

	private element(node: InternalNode): UIElement {

		let element = this.elements.get( node );
		if ( element ) return element;
		element = {
			setImage: image => { this.setNodeImage( node, image ); },
			setVariant: variant => { this.setNodeVariant( node, variant ); },
			setText: text => { this.setNodeText( node, text ); },
			show: () => { this.showNode( node ); },
			hide: () => { this.hideNode( node ); },
			animate: (name, options) => {

				if ( !this.animateNode( node, name, options ) ) throw new Error( `Unknown animation "${ name }" for UI node "${ node.descriptor.id ?? node.descriptor.type }"` );

			},
			playShader: name => { this.playNodeShader( node, name ); },
			stopShader: name => { this.stopNodeShader( node, name ); },
			setShaderProgress: (name, value) => { this.setNodeShaderProgress( node, name, value ); },
		};
		this.elements.set( node, element );
		return element;

	}

	focus(id: string): void {

		const node = this.requireNode( id );
		if ( !node.descriptor.focusable ) throw new Error( `UI node "${ id }" is not keyboard-focusable` );
		if ( !this.input.isVisible( node ) ) return;
		this.input.setFocused( node );

	}

	private requireNode(id: string): InternalNode {

		const node = this.byId.get( id );
		if ( !node ) throw new Error( `Unknown UI node: "${ id }"` );
		return node;

	}

	enter(): void {

		for ( const node of this.nodes ) this.enteredNodes.add( node );
		this.play( 'enter' );
		this.play( 'idle' );

	}

	exit(): void {

		this.enteredNodes.clear();
		this.play( 'exit' );

	}

	find(id: string): UIRuntimeNode | undefined {

		return this.byId.get( id );

	}

	destroy(): void {

		++this.lifecycle;
		// Drop pending input first: stopping tweens fires their interrupt callbacks.
		this.input.reset();
		this.exitFinalizers.clear();
		for ( const node of this.nodes ) {

			this.animationDriver?.stop( node.block );
			componentLifecycle( node.block ).onUIDispose?.();
			node.shadow?.release();

		}
		if ( this.ownsAnimationDriver ) this.animationDriver?.dispose?.();
		if ( this.root ) {

			this.scene?.remove( this.root.block );
			this.root.block.clear();

		}
		for ( const texture of this.ownedTextures ) texture.dispose();
		this.ownedTextures.clear();
		this.textureCache.clear();
		this.nodes.length = 0;
		this.dynamicNodes.length = 0;
		this.shaderNodes.length = 0;
		this.byId.clear();
		this.enteredNodes.clear();
		this.disabledNodes.clear();
		this.exitFinalizers.clear();
		this.root = undefined;
		this.scene = undefined;
		this.viewport = undefined;

	}

}
