import {
	Color,
	LinearFilter,
	TextureLoader,
	Vector3,
	type Object3D,
	type Scene,
	type Material,
	type Texture,
} from 'three';
import Block from '../components/Block.js';
import UpdateManager from '../components/core/UpdateManager.js';
import type { BackgroundShader } from '../components/core/MeshUIComponent.js';
import { resolveDimension } from '../style/dimension.js';
import { pickBreakpoint } from '../style/breakpoint.js';
import { marginAcross, paddingAcross, paddingOf, type Edged } from '../utils/block-layout/Edges.js';
import { getUIComponentFactory, loadUIComponents } from './registry.js';
import { GsapUIAnimationDriver } from './gsapDriver.js';
import { UIShadow } from './shadow.js';
import type {
	MountedUI,
	UIAnimation,
	UIAnimationContext,
	UIAnimationDriver,
	UIAnimationPlaybackOptions,
	UIAnimationPhase,
	UIComponentFrame,
	UIComponentLifecycle,
	UIDeclarativeStyle,
	UIFontWeight,
	UIElement,
	UIInteractionEvent,
	UIKeyboardEvent,
	UIAtlasImage,
	UIImage,
	UIText,
	UIKey,
	UIMountOptions,
	UINode,
	UIResolvedSize,
	UIRuntimeNode,
	UIShader,
	UIViewport,
	UIAnchorPoint,
	UIAnchorValue,
} from './types.js';

const JUSTIFY = { 'flex-start': 'start', 'flex-end': 'end' } as const;
// stretch: UIRoot sizes the children itself (stretchOf), and the core only centres them.
const ALIGN = { 'flex-start': 'start', 'flex-end': 'end', stretch: 'center' } as const;

interface ResolvedImage {
	texture: Texture;
	width?: number;
	height?: number;
	uv: readonly [number, number, number, number];
}

interface InternalNode extends UIRuntimeNode {
	order: number;
	stackZ: number;
	parent: InternalNode | null;
	children: InternalNode[];
	size: UIResolvedSize;
	baseX: number;
	baseY: number;
	imageAspect?: number;
	variantTextures: Map<string, ResolvedImage>;
	imageRequest: number;
	currentText?: UIText;
	resolvedStyle: UIDeclarativeStyle;
	/** A texture was applied once; later swaps keep the (possibly animated) opacity. */
	textured: boolean;
	/**
	 * Where code put it (setRuntimePosition), kept through every relayout (resize, setStyle, an
	 * image's size arriving) in place of its style's position, till clearRuntimePosition.
	 */
	runtimePosition?: { x: number; y: number };
	/**
	 * The block options its style set on the last layout, and what each was before its style first
	 * set it: a key its style drops (a breakpoint's, say) goes back to that.
	 */
	styled?: { keys: Set<string>; before: Map<string, unknown> };
	/** What its parent laid it out in, last layout: its own subtree lays out again from it alone. */
	basis?: UIViewport;
	/** Its shadow or glow, once its style has asked for one. */
	shadow?: UIShadow;
	/** Its own components (its block, and the text in it that is no node's), for groupOpacity. */
	parts?: GroupPart[];
	/** groupOpacity has dimmed it: it is put back once that is gone. */
	grouped?: boolean;
	/** Its style set its groupOpacity on the last layout. */
	styledGroup?: boolean;
	/** Its main-axis size, as its parent's flexGrow handed it out this layout (over its style's). */
	grown?: { axis: 'w' | 'h'; size: number };
}

/** A component whose opacity uniforms a group fades. */
interface GroupPart {
	backgroundUniforms?: { u_opacity: { value: number }; u_borderOpacity: { value: number } };
	textUniforms?: { u_opacity: { value: number } };
}

/** A uniform's own value (what the component last wrote), and what a group made of it. */
const groupBases = new WeakMap<{ value: number }, { base: number; written: number }>();

/** Sets a uniform to its own value times `factor`; with `1`, back to its own value. */
function scaleUniform(uniform: { value: number } | undefined, factor: number): void {

	if ( !uniform ) return;
	let record = groupBases.get( uniform );
	// Written since: that is its own value now.
	if ( record && uniform.value !== record.written ) record = undefined;
	const base = record?.base ?? uniform.value;
	if ( factor === 1 ) {

		uniform.value = base;
		groupBases.delete( uniform );
		return;

	}
	uniform.value = base * factor;
	groupBases.set( uniform, { base, written: uniform.value } );

}

const RENDER_ORDER_STRIDE = 1_000_000;

const TRANSFORM_ORIGINS: Record<Exclude<UIAnchorValue, UIAnchorPoint>, UIAnchorPoint> = {
	'top-left': { x: 0, y: 0 }, top: { x: 0.5, y: 0 }, 'top-right': { x: 1, y: 0 },
	left: { x: 0, y: 0.5 }, center: { x: 0.5, y: 0.5 }, right: { x: 1, y: 0.5 },
	'bottom-left': { x: 0, y: 1 }, bottom: { x: 0.5, y: 1 }, 'bottom-right': { x: 1, y: 1 },
};

function transformOrigin(value: UIAnchorValue | undefined): UIAnchorPoint {

	return typeof value === 'string' ? TRANSFORM_ORIGINS[ value ] : value ?? TRANSFORM_ORIGINS.center;

}

function compareStack(a: InternalNode, b: InternalNode): number {

	return a.stackZ - b.stackZ || a.order - b.order;

}

function disableDepth(material: Material | Material[]): void {

	for ( const item of Array.isArray( material ) ? material : [ material ] ) {

		item.depthTest = false;
		item.depthWrite = false;

	}

}

function componentLifecycle(block: Block): UIComponentLifecycle {

	return block as unknown as UIComponentLifecycle;

}

/** Press visuals: the `onUIPress`/`onUIRelease` hooks, else a Button-like `press()`/`release()` pair. */
function setPressVisual(block: Block, pressed: boolean): void {

	const target = block as unknown as UIComponentLifecycle & { press?: unknown; release?: unknown };
	if ( target.onUIPress || target.onUIRelease ) {

		if ( pressed ) target.onUIPress?.();
		else target.onUIRelease?.();

	} else if ( typeof target.press === 'function' && typeof target.release === 'function' ) {

		( pressed ? target.press : target.release ).call( block );

	}

}

/** Seconds an animation needs to finish, `Infinity` for an endless repeat. */
function animationSeconds(animation: UIAnimation | undefined): number {

	if ( !animation ) return 0;
	const repeat = animation.repeat ?? 0;
	if ( repeat < 0 ) return Number.POSITIVE_INFINITY;
	return ( animation.delay ?? 0 ) + ( animation.duration ?? 0.3 ) * ( repeat + 1 );

}

/** Grace added to the press/release durations before a stuck interaction is abandoned. */
const PRESS_SETTLE_GRACE = 0.5;

function nowSeconds(): number {

	return performance.now() / 1000;

}

interface PressInteraction {
	node: InternalNode;
	released: boolean;
	inside: boolean;
	completed: boolean;
	releasing: boolean;
	/** Time after which a released interaction no longer blocks input (driver never settled it). */
	deadline: number;
}

function imageSize(texture: Texture): { w: number; h: number; aspect: number } | undefined {

	const image = texture.image as { width?: number; height?: number } | undefined;
	const w = image?.width ?? 0;
	const h = image?.height ?? 0;
	return w > 0 && h > 0 ? { w, h, aspect: w / h } : undefined;

}

function isAtlasImage(image: UIImage): image is UIAtlasImage {

	return typeof image === 'object' && !( image as Texture ).isTexture && 'src' in image && 'uv' in image;

}

function resolve(value: import('../style/dimension.js').Dimension | undefined, basis: number, scale: number): number | undefined {

	return resolveDimension( value, basis, scale );

}

function constrain(value: number, min: number | undefined, max: number | undefined): number {

	// Match CSS sizing: the minimum wins when it is greater than the maximum.
	return Math.max( min ?? Number.NEGATIVE_INFINITY, Math.min( max ?? Number.POSITIVE_INFINITY, value ) );

}

function shaderPlayback(shader: UIShader): import('../components/core/MeshUIComponent.js').BackgroundShaderPlayback {

	const autoplay = shader.playback?.autoplay ?? true;
	const duration = shader.playback?.duration;
	if ( duration !== undefined && duration <= 0 ) throw new RangeError( 'Shader playback duration must be positive' );
	return {
		name: shader.name,
		autoplay,
		loop: shader.playback?.loop ?? autoplay,
		...( duration !== undefined ? { duration } : {} ),
		active: autoplay,
		paused: false,
		elapsed: 0,
	};

}

function backgroundShader(shader: UIShader, getSize: () => UIResolvedSize): import('../components/core/MeshUIComponent.js').BackgroundShader {

	if ( shader.type === 'shine' ) {

		return {
			type: 'shine',
			playback: shaderPlayback( shader ),
			color: new Color( shader.color ?? 0xffffff ),
			opacity: Math.min( 1, Math.max( 0, shader.opacity ?? 0.65 ) ),
			width: Math.max( 0.001, shader.width ?? 0.16 ),
			angle: Math.min( 80, Math.max( -80, shader.angle ?? 20 ) ),
			speed: Math.max( 0.001, shader.speed ?? 0.7 ),
		};

	}
	if ( shader.type === 'blink' ) {

		return {
			type: 'blink',
			playback: shaderPlayback( shader ),
			color: new Color( shader.color ?? 0xffffff ),
			opacity: Math.min( 1, Math.max( 0, shader.opacity ?? 0.25 ) ),
			speed: Math.max( 0.001, shader.speed ?? 1 ),
		};

	}
	if ( shader.type === 'progress' ) {

		return {
			type: 'progress',
			playback: shaderPlayback( shader ),
			value: Math.min( 1, Math.max( 0, shader.value ?? 0 ) ),
			direction: shader.direction ?? 'horizontal',
			color: new Color( shader.color ?? 0xffffff ),
			opacity: Math.min( 1, Math.max( 0, shader.opacity ?? 1 ) ),
		};

	}

	const uniforms = Object.fromEntries( Object.entries( shader.uniforms ?? {} ).map( ( [ name, value ] ) => [ name, { value } ] ) );
	return {
		type: 'custom',
		playback: shaderPlayback( shader ),
		fragment: shader.fragment,
		uniforms,
		...( shader.update ? { update: time => shader.update!( { time, size: getSize(), uniforms } ) } : {} ),
	};

}

function backgroundShaderStack(shader: UIShader | readonly UIShader[], getSize: () => UIResolvedSize): import('../components/core/MeshUIComponent.js').BackgroundShader[] {

	return ( Array.isArray( shader ) ? shader : [ shader ] ).map( item => backgroundShader( item, getSize ) );

}

function normalizedFontWeight(weight: UIFontWeight): number {

	const numeric = weight === 'normal' ? 400 : weight === 'bold' ? 700 : Number( weight );
	return Math.min( 0.18, Math.max( -0.1, ( numeric - 400 ) / 300 * 0.08 ) );

}

/**
 * What a node's background opacity is of its `opacity`: its style's backgroundOpacity, or none at
 * all for a Text that asks for no background (its box would cover what's behind its letters).
 */
function backgroundFactor(node: InternalNode, style: UIDeclarativeStyle): number | undefined {

	if ( node.descriptor.type === 'Text' && style.backgroundColor === undefined && style.backgroundOpacity === undefined ) return 0;
	return style.backgroundOpacity;

}

/** One side of a style's margin or padding, resolved as blockOptions does: its own, else the all-round one. */
function edgeOf(kind: 'margin' | 'padding', side: 'Top' | 'Right' | 'Bottom' | 'Left', style: UIDeclarativeStyle, basis: UIViewport): number {

	const own = style[ `${ kind }${ side }` ];
	if ( own !== undefined ) return resolve( own, side === 'Top' || side === 'Bottom' ? basis.h : basis.w, basis.s ) ?? 0;
	return resolve( style[ kind ], basis.h, basis.s ) ?? 0;

}

/** A style's one-side margins or paddings, resolved: top and bottom against the height, left and right the width. */
function sides(kind: 'margin' | 'padding', style: UIDeclarativeStyle, basis: UIViewport): Record<string, number | undefined> {

	const out: Record<string, number | undefined> = {};
	for ( const side of [ 'Top', 'Right', 'Bottom', 'Left' ] as const ) {

		const value = style[ `${ kind }${ side }` ];
		if ( value !== undefined ) out[ `${ kind }${ side }` ] = resolve( value, side === 'Top' || side === 'Bottom' ? basis.h : basis.w, basis.s );

	}
	return out;

}

function blockOptions(style: UIDeclarativeStyle, basis: UIViewport, background?: number): Parameters<Block['set']>[0] {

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
function styledOptions(node: InternalNode, options: Parameters<Block['set']>[0]): Parameters<Block['set']>[0] {

	const styled = node.styled ??= { keys: new Set(), before: new Map() };
	const block = node.block as unknown as Record<string, unknown>;
	const keys = new Set( Object.keys( options ) );
	for ( const key of keys ) if ( !styled.before.has( key ) ) styled.before.set( key, block[ key ] );
	const out = options as Record<string, unknown>;
	for ( const key of styled.keys ) if ( !keys.has( key ) ) out[ key ] = styled.before.get( key );
	styled.keys = keys;
	return options;

}

/** Same content: the same string, or spans with the same text and style. */
function sameText(a: UIText | undefined, b: UIText): boolean {

	if ( typeof a === 'string' || typeof b === 'string' || !a ) return a === b;
	return a.length === b.length && a.every( ( span, index ) => span.text === b[ index ]!.text && JSON.stringify( span.style ?? {} ) === JSON.stringify( b[ index ]!.style ?? {} ) );

}

/** A node and everything under it, depth first. */
function subtree(node: InternalNode, out: InternalNode[] = []): InternalNode[] {

	out.push( node );
	for ( const child of node.children ) subtree( child, out );
	return out;

}

function hasPointerEvents(node: UINode): boolean {

	const events = node.events;
	return Boolean( node.focusable || events?.press || events?.pressStart || events?.pressEnd || events?.pointerEnter || events?.pointerLeave );

}

function isArrowKey(key: UIKey): key is 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' {

	return key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight';

}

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
	/** Nodes with pointerEnter/pointerLeave; hover hit-tests are skipped without them. */
	private hoverNodeCount = 0;
	private readonly interactiveNodes: InternalNode[] = [];
	private readonly interactiveNodeSet = new Set<InternalNode>();
	private readonly focusableNodes: InternalNode[] = [];
	private readonly byId = new Map<string, InternalNode>();
	private readonly ownedTextures = new Set<Texture>();
	private readonly textureCache = new Map<string, Promise<Texture>>();
	private readonly pressHandlers = new Map<string, Set<() => void>>();
	private pressed?: InternalNode;
	private pressInteraction?: PressInteraction;
	private hovered?: InternalNode;
	private focused?: InternalNode;
	private readonly enteredNodes = new Set<InternalNode>();
	private readonly disabledNodes = new Set<InternalNode>();
	private readonly exitFinalizers = new Map<InternalNode, () => void>();
	private readonly elements = new WeakMap<InternalNode, UIElement>();
	private readonly hitPoint = new Vector3();
	private readonly focusOrigin = new Vector3();
	private readonly focusCandidate = new Vector3();
	private lifecycle = 0;

	constructor(readonly descriptor: UINode) {}

	private get driver(): UIAnimationDriver {

		if ( !this.animationDriver ) {

			this.animationDriver = new GsapUIAnimationDriver();
			this.ownsAnimationDriver = true;

		}
		return this.animationDriver;

	}

	/** True when some node reacts to pointerEnter/pointerLeave, so hover needs hit-testing. */
	get hasHoverHandlers(): boolean { return this.hoverNodeCount > 0; }

	/** Some node's style has had overflow: 'hidden': the renderer must clip (UIRuntime turns it on). */
	clipping = false;

	/** True while a pointer press that started on a UI node is held. */
	get isPressing(): boolean { return this.pressed !== undefined; }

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
		this.interactiveNodes.sort( compareStack );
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
		if ( descriptor.events?.pointerEnter || descriptor.events?.pointerLeave ) this.hoverNodeCount++;
		if ( hasPointerEvents( descriptor ) || ( descriptor.id && this.pressHandlers.has( descriptor.id ) ) ) this.ensureInteractive( node );
		if ( descriptor.focusable ) this.focusableNodes.push( node );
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
	 * Re-runs layout without stopping animations: each node's animation offset
	 * from its layout base is carried over to the new base, and running tweens
	 * (idle loops, timelines, user onComplete callbacks) keep playing.
	 */
	/**
	 * Lays the tree out again, or (`from`) one node's subtree: a node's size and place come from its
	 * own style and its parent's, never its children's, so nothing outside it moves.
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
		this.layoutNode( start, start === this.root ? { w: viewport.w, h: viewport.h, s: viewport.s } : start.basis! );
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

			if ( this.isVisible( node ) ) node.block.updateBackgroundShaderTime( timeSeconds );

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

	private layoutNode(node: InternalNode, basis: UIViewport): void {

		node.basis = basis;
		const breakpoint = pickBreakpoint( this.viewport! );
		const style = this.styleOf( node );
		node.resolvedStyle = style;
		if ( style.overflow === 'hidden' ) this.clipping = true;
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
		if ( style.position === 'absolute' || node === this.root ) {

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

					this.layoutNode( child, { w, h, s: basis.s } );
					continue;

				}
				const index = flowIndex++;
				const column = index % columns;
				const row = Math.floor( index / columns );
				this.layoutNode( child, { w: cellW, h: cellH, s: basis.s } );
				if ( !child.runtimePosition ) child.block.position.set(
					-w / 2 + cellW / 2 + column * ( cellW + gap ),
					h / 2 - cellH / 2 - row * ( cellH + gap ),
					child.block.position.z,
				);

			}

		} else {

			for ( const child of node.children ) {

				child.grown = undefined;
				this.layoutNode( child, { w, h, s: basis.s } );

			}
			this.growChildren( node, row, gap ?? 0 );

		}

	}

	/** A node's style: its own, and its breakpoint's over it. */
	private styleOf(node: InternalNode): UIDeclarativeStyle {

		return { ...node.descriptor.style, ...node.descriptor.responsive?.[ pickBreakpoint( this.viewport! ) ] };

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
		if ( natural || node === this.root ) {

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
			const block = node.block as unknown as { width?: number; height?: number };
			node.block.set( styledOptions( node, this.styleOptions( node, style, basis, block.width ?? 1, block.height ?? 1 ) ) );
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
	private styleOptions(node: InternalNode, style: UIDeclarativeStyle, basis: UIViewport, w: number, h: number): Parameters<Block['set']>[0] {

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
			this.layoutNode( child, child.basis! );

		}

	}

	/**
	 * groupOpacity, down the tree: each node's own opacity uniforms times every groupOpacity from
	 * the root to it. Run before each render (after the components' own updates, which may
	 * rewrite them); costs nothing where no group is below 1.
	 */
	applyGroupOpacity(): void {

		const factors = new Map<InternalNode, number>();
		for ( const node of this.nodes ) {

			const own = ( node.block.userData.uiGroupOpacity as number | undefined ) ?? 1;
			const factor = ( node.parent ? factors.get( node.parent ) ?? 1 : 1 ) * own;
			factors.set( node, factor );
			if ( factor === 1 && !node.grouped ) continue;
			node.parts ??= this.groupParts( node );
			for ( const part of node.parts ) {

				scaleUniform( part.backgroundUniforms?.u_opacity, factor );
				scaleUniform( part.backgroundUniforms?.u_borderOpacity, factor );
				scaleUniform( part.textUniforms?.u_opacity, factor );

			}
			if ( node.shadow ) node.shadow.groupOpacity = factor;
			node.grouped = factor !== 1;

		}

	}

	/** A node's block and the components under it that belong to no other node (a Text's label). */
	private groupParts(node: InternalNode): GroupPart[] {

		const blocks = new Set( this.nodes.map( other => other.block as Object3D ) );
		const parts: GroupPart[] = [];
		const visit = ( object: Object3D ): void => {

			if ( ( object as GroupPart ).backgroundUniforms || ( object as GroupPart ).textUniforms ) parts.push( object as GroupPart );
			for ( const child of object.children ) if ( !blocks.has( child ) ) visit( child );

		};
		visit( node.block );
		return parts;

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
		for ( let current: InternalNode | null | undefined = this.focused; current; current = current.parent ) {

			if ( current === node ) {

				this.clearFocus();
				break;

			}

		}
		this.disabledNodes.add( node );
		// A press held inside the disabled subtree is abandoned (no press event).
		if ( this.pressed && this.isInside( this.pressed, node ) ) this.abandonPress();
		if ( this.pressInteraction && this.isInside( this.pressInteraction.node, node ) ) this.pressInteraction = undefined;
		if ( this.hovered && this.isInside( this.hovered, node ) ) this.hovered = undefined;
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
		else this.applySpans( node, node.basis ?? this.viewport! );

	}

	/** A Text's spans, each its own style over the Text's, resolved as the Text's own is. */
	private applySpans(node: InternalNode, basis: UIViewport): void {

		const text = node.currentText;
		const target = node.block as unknown as { setSpans?: (spans: { content: string; options: Record<string, unknown> }[]) => void };
		if ( typeof text === 'string' || !text || !target.setSpans ) return;
		const style = node.resolvedStyle;
		target.setSpans( text.map( span => ( {
			content: span.text,
			options: blockOptions( { ...style, ...span.style }, basis ) as Record<string, unknown>,
		} ) ) );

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

	private interactionEvent(target: InternalNode, currentTarget: InternalNode = target): UIInteractionEvent {

		return {
			target: this.element( target ),
			currentTarget: this.element( currentTarget ),
			ui: this,
		};

	}

	onPress(id: string, handler: () => void): void {

		let handlers = this.pressHandlers.get( id );
		if ( !handlers ) {

			handlers = new Set();
			this.pressHandlers.set( id, handlers );

		}
		handlers.add( handler );
		const node = this.byId.get( id );
		if ( node ) this.ensureInteractive( node );

	}

	focus(id: string): void {

		const node = this.requireNode( id );
		if ( !node.descriptor.focusable ) throw new Error( `UI node "${ id }" is not keyboard-focusable` );
		if ( !this.isVisible( node ) ) return;
		this.setFocused( node );

	}

	clearFocus(): void { this.setFocused( undefined ); }

	private setFocused(node: InternalNode | undefined): void {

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
		this.root?.block.updateMatrixWorld( true );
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

			const controller = this;
			const event: UIKeyboardEvent = {
				key,
				target: this.element( target ),
				get currentTarget() { return currentTargetElement!; },
				ui: controller,
				preventDefault: () => { defaultPrevented = true; },
				stopPropagation: () => { propagationStopped = true; },
				get defaultPrevented() { return defaultPrevented; },
			};
			for ( let current: InternalNode | null = target; current && !propagationStopped; current = current.parent ) {

				const handler = current.descriptor.events?.keyDown;
				if ( !handler ) continue;
				currentTargetElement = this.element( current );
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

	private hit(node: InternalNode, x: number, y: number): boolean {

		// Not where an overflow: 'hidden' above cuts it off.
		for ( let clip = node.parent; clip; clip = clip.parent ) {

			if ( clip.resolvedStyle.overflow !== 'hidden' ) continue;
			const at = clip.block.worldToLocal( this.hitPoint.set( x, y, 0 ) );
			const box = clip.block as unknown as Edged;
			if ( at.x < -clip.size.w / 2 + paddingOf( box, 'Left' ) || at.x > clip.size.w / 2 - paddingOf( box, 'Right' )
				|| at.y < -clip.size.h / 2 + paddingOf( box, 'Bottom' ) || at.y > clip.size.h / 2 - paddingOf( box, 'Top' ) ) return false;

		}
		const local = node.block.worldToLocal( this.hitPoint.set( x, y, 0 ) );
		const slop = node.descriptor.hitSlop;
		if ( slop === undefined ) return Math.abs( local.x ) <= node.size.w / 2 && Math.abs( local.y ) <= node.size.h / 2;
		const s = this.viewport?.s ?? 1;
		const side = ( value: number | undefined ) => ( value ?? 0 ) * s;
		const edges = typeof slop === 'number' ? { top: slop, right: slop, bottom: slop, left: slop } : slop;
		return local.x >= -node.size.w / 2 - side( edges.left ) && local.x <= node.size.w / 2 + side( edges.right )
			&& local.y >= -node.size.h / 2 - side( edges.bottom ) && local.y <= node.size.h / 2 + side( edges.top );

	}

	private isVisible(node: InternalNode): boolean {

		for ( let current: InternalNode | null = node; current; current = current.parent ) {

			if ( !current.block.visible || this.disabledNodes.has( current ) ) return false;

		}
		return true;

	}

	private isRendered(node: InternalNode): boolean {

		for ( let current: InternalNode | null = node; current; current = current.parent ) {

			if ( !current.block.visible ) return false;

		}
		return true;

	}

	private isInside(node: InternalNode, ancestor: InternalNode): boolean {

		for ( let current: InternalNode | null = node; current; current = current.parent ) {

			if ( current === ancestor ) return true;

		}
		return false;

	}

	private topModal(): InternalNode | undefined {

		let top: InternalNode | undefined;
		for ( const node of this.nodes ) if ( node.descriptor.modal && this.isRendered( node ) && ( !top || compareStack( node, top ) > 0 ) ) top = node;
		return top;

	}

	private hitInteractive(x: number, y: number): InternalNode | undefined {

		this.root?.block.updateMatrixWorld( true );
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
			this.driver.play( this.animationContext( node ), animation, { onComplete: settle, onInterrupt: settle } );

		} else this.pressInteraction = undefined;
		return true;

	}

	private finishPressInteraction(interaction: PressInteraction): void {

		if ( this.pressInteraction !== interaction ) return;
		const release = interaction.node.descriptor.animation?.release;
		if ( release && !interaction.releasing && this.isVisible( interaction.node ) ) {

			interaction.releasing = true;
			const done = (): void => { this.completePressInteraction( interaction ); };
			this.driver.play( this.animationContext( interaction.node ), release, { onComplete: done, onInterrupt: done } );
			return;

		}
		this.completePressInteraction( interaction );

	}

	private completePressInteraction(interaction: PressInteraction): void {

		if ( this.pressInteraction !== interaction ) return;
		this.pressInteraction = undefined;
		const press = interaction.node.descriptor.animation?.press;
		if ( press?.from ) this.driver.apply( this.animationContext( interaction.node ), press.from );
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

	destroy(): void {

		++this.lifecycle;
		// Drop pending state first: stopping tweens fires their interrupt callbacks.
		this.pressed = undefined;
		this.pressInteraction = undefined;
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
		this.pressHandlers.clear();
		this.interactiveNodes.length = 0;
		this.interactiveNodeSet.clear();
		this.focusableNodes.length = 0;
		this.nodes.length = 0;
		this.dynamicNodes.length = 0;
		this.shaderNodes.length = 0;
		this.hoverNodeCount = 0;
		this.byId.clear();
		this.enteredNodes.clear();
		this.disabledNodes.clear();
		this.exitFinalizers.clear();
		this.root = undefined;
		this.scene = undefined;
		this.viewport = undefined;
		this.pressed = undefined;
		this.pressInteraction = undefined;
		this.hovered = undefined;
		this.focused = undefined;

	}

}
