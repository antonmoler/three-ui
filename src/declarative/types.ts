import type { Color, ColorRepresentation, Matrix3, Matrix4, Object3D, Scene, Texture, TextureLoader, Vector2, Vector3, Vector4 } from 'three';
import type Block from '../components/Block.js';
import type { FontJSON } from '../components/core/font-types.js';
import type { Dimension } from '../style/dimension.js';
import type { Breakpoint } from '../style/breakpoint.js';

export interface UIViewport {
	/** Available UI width in CSS pixels. */
	w: number;
	/** Available UI height in CSS pixels. */
	h: number;
	/** Scale applied to numeric design-pixel dimensions. */
	s: number;
}

/** Named point inside a rectangular component. */
export type UIAnchor =
	| 'top-left' | 'top' | 'top-right'
	| 'left' | 'center' | 'right'
	| 'bottom-left' | 'bottom' | 'bottom-right';

/** Normalized point: `{ x: 0, y: 0 }` is top-left and `{ x: 1, y: 1 }` is bottom-right. */
export interface UIAnchorPoint { x: number; y: number }

export type UIAnchorValue = UIAnchor | UIAnchorPoint;

/** CSS-like layout and visual properties supported by declarative nodes. */
/** What one run of a Text can look like on its own: over the Text's style. */
export type UITextSpanStyle = Pick<UIDeclarativeStyle,
	'color' | 'fontSize' | 'fontWeight' | 'letterSpacing' | 'textStrokeWidth' | 'textStrokeColor' | 'textStrokeExpand'>;

/** One run of a Text in its own style: `[{ text: 'TAP ' }, { text: 'HERE', style: { color: '#ffd93b' } }]`. */
export interface UITextSpan {
	text: string;
	style?: UITextSpanStyle;
}

/** A Text's content: plain, or runs in their own styles, laid out (and wrapped) as one. */
export type UIText = string | readonly UITextSpan[];

export interface UIDeclarativeStyle {
	/** Child layout mode. `flex` is the default; `grid` creates equal responsive cells. */
	display?: 'flex' | 'grid';
	/** Number of equal columns when `display` is `grid`. Defaults to `1`. */
	gridTemplateColumns?: number;
	/**
	 * Space between flex children along `flexDirection` (none before the first or after the last), or between
	 * grid cells. Number = scaled design px; `px` = fixed CSS px; percentage = this node's own width (row, grid)
	 * or height (column).
	 */
	gap?: Dimension;
	/** Node width. Number = scaled design px; `px` = fixed CSS px; percentage = parent width. */
	width?: Dimension;
	/** Node height. Number = scaled design px; `px` = fixed CSS px; percentage = parent height. */
	height?: Dimension;
	/** Minimum node width. Number = scaled design px; `px` = fixed CSS px; percentage = parent width. */
	minWidth?: Dimension;
	/** Maximum node width. Number = scaled design px; `px` = fixed CSS px; percentage = parent width. */
	maxWidth?: Dimension;
	/** Minimum node height. Number = scaled design px; `px` = fixed CSS px; percentage = parent height. */
	minHeight?: Dimension;
	/** Maximum node height. Number = scaled design px; `px` = fixed CSS px; percentage = parent height. */
	maxHeight?: Dimension;
	/** Width divided by height. Used to infer a missing width or height. */
	aspectRatio?: number;
	/** Outer spacing used by the parent flex layout, on every side. Percentages: of the viewport height. */
	margin?: Dimension;
	/** One side's margin, over `margin`. Percentages: of the viewport height (top, bottom) or width (left, right). */
	marginTop?: Dimension;
	marginRight?: Dimension;
	marginBottom?: Dimension;
	marginLeft?: Dimension;
	/** Inner spacing between this node's edges and its children (or its text), on every side. */
	padding?: Dimension;
	/** One side's padding, over `padding`: uneven, it moves the content off the middle. Percentages as for `marginTop`. */
	paddingTop?: Dimension;
	paddingRight?: Dimension;
	paddingBottom?: Dimension;
	paddingLeft?: Dimension;
	/** `absolute` removes the node from its parent's flex layout. */
	position?: 'relative' | 'absolute';
	/** Distance from the parent's left edge. Use `20px` for an unscaled screen-pixel inset. */
	left?: Dimension;
	/** Distance from the parent's right edge. Use `20px` for an unscaled screen-pixel inset. */
	right?: Dimension;
	/** Distance from the parent's top edge. Use `20px` for an unscaled screen-pixel inset. */
	top?: Dimension;
	/** Distance from the parent's bottom edge. Use `20px` for an unscaled screen-pixel inset. */
	bottom?: Dimension;
	/** Horizontal offset from the node's normal layout position. */
	x?: Dimension;
	/** Vertical offset from the node's normal layout position. */
	y?: Dimension;
	/** Integer stacking level. Larger values render and receive pointer input above smaller values. Inherited by children. */
	zIndex?: number;
	/** Pivot used by scale and rotation animations. Defaults to `center`; accepts a named anchor or normalized point. */
	transformOrigin?: UIAnchorValue;
	/** Main direction in which children are arranged. */
	flexDirection?: 'row' | 'row-reverse' | 'column' | 'column-reverse';
	/**
	 * Share of its parent's spare main-axis room (what its flow children, their margins and the
	 * gaps leave inside the padding) this one grows by, on top of its own size, as CSS's flex-grow.
	 */
	flexGrow?: number;
	/**
	 * `'wrap'`: flow children that don't fit along the main axis go on further lines, each laid out
	 * by justifyContent and alignItems on its own, the lines stacked `gap` apart from the cross axis's
	 * start (or middle, or end, as alignItems is center or flex-end). Default `'nowrap'`.
	 */
	flexWrap?: 'nowrap' | 'wrap';
	/**
	 * `'hidden'`: its children (their text, images, shadows, particles, and theirs) are cut off
	 * at its content box (inside its padding; square, whatever its borderRadius), drawn and tapped
	 * alike. Default `'visible'`.
	 */
	overflow?: 'visible' | 'hidden';
	/** Distribution of children along the main axis. */
	justifyContent?: 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
	/** Alignment of children along the cross axis. */
	alignItems?: 'flex-start' | 'flex-end' | 'center' | 'stretch';
	/** Background color accepted by `THREE.Color`, for example `0xff00aa` or `'#ff00aa'`. */
	backgroundColor?: string | number;
	/**
	 * Node opacity from `0` (transparent) to `1` (opaque): its background or image, and its text.
	 * Animating `opacity` fades the same.
	 */
	opacity?: number;
	/**
	 * The background's own opacity, multiplied by `opacity` (so a fade still fades it). A `Text`
	 * draws no background unless it has `backgroundColor` or this.
	 */
	backgroundOpacity?: number;
	/** How an image texture maps into its resolved box. Defaults to `stretch`. */
	imageFit?: 'stretch' | 'contain' | 'cover';
	/**
	 * 9-slice: how far in from its top, right, bottom and left edge the image's corners end, in
	 * image pixels (one number: all four). Corners keep their size, edges stretch one way, the
	 * middle both: a button or panel art at any size without its rounded corners going out of
	 * shape. Over `imageFit`.
	 */
	imageSlice?: number | [ top: number, right: number, bottom: number, left: number ];
	/** How big the sliced corners come out: design px per image pixel. Defaults to `1`. */
	imageSliceScale?: number;
	/** Border color accepted by `THREE.Color`. */
	borderColor?: string | number;
	/** Border opacity from `0` to `1`. */
	borderOpacity?: number;
	/** Corner radius in design pixels. */
	borderRadius?: number;
	/**
	 * A soft shadow under the node, or a glow (no offset, a bright colour), its corners rounded as
	 * its `borderRadius`. Any `shadow*` key turns it on. Colour accepted by `THREE.Color`; black by default.
	 */
	shadowColor?: string | number;
	/** Shadow opacity from `0` to `1`, times the node's own `opacity`. Defaults to `1`. */
	shadowOpacity?: number;
	/** How soft its edge is, design px (fading out this far either side of it). Defaults to `8`. */
	shadowRadius?: number;
	/** How far it reaches past the node's edges before it fades, design px. Defaults to `0`. */
	shadowSpread?: number;
	/** How far it falls from under the node, design px: right and down. Defaults to none. */
	shadowOffset?: { width?: number; height?: number };
	/**
	 * Fades the node and everything in it together, from `0` to `1`: backgrounds, images, borders,
	 * text, shadows, times their own opacity (nested groups multiply). Unlike `opacity`, which is
	 * this node's own background's alone. Animatable as `groupOpacity`. Defaults to `1`.
	 */
	groupOpacity?: number;
	/** Border width in design pixels. */
	borderWidth?: number;
	/** Registered MSDF font name. Equivalent to React Native `fontFamily`. */
	fontFamily?: string;
	/** Text size. Number = scaled design px; `px` = fixed CSS px; percentage = parent width. */
	fontSize?: Dimension;
	/** React Native-like text weight. `normal` = 400 and `bold` = 700. */
	fontWeight?: UIFontWeight;
	/** Glyph color accepted by `THREE.Color`. */
	color?: string | number;
	/** Horizontal glyph alignment inside the text box. */
	textAlign?: UITextAlign;
	/** Extra spacing between glyphs in scaled design pixels. */
	letterSpacing?: number;
	/** MSDF outline width in scaled design pixels. Three UI extension to React Native text styles. */
	textStrokeWidth?: number;
	/** MSDF outline color accepted by `THREE.Color`. */
	textStrokeColor?: string | number;
	/**
	 * Extra room for a thick outline, in font-atlas texels: past the font's distance field the
	 * outline is cut off flat and ragged. Raise it (2–4) until a thick stroke comes out round.
	 */
	textStrokeExpand?: number;
	/**
	 * What of the text `justifyContent` places in its box: its line boxes (`'line'`, the default:
	 * a font's room above its capitals makes centred text look low) or its capitals (`'cap'`:
	 * centred caps look centred; at `flex-start` their tops touch the top, at `flex-end` the last
	 * baseline touches the bottom). Like CSS `text-box-edge: cap`.
	 */
	textBoxEdge?: 'line' | 'cap';
	/**
	 * Sizes the text to its box: `shrink` makes it smaller till it fits (never bigger than
	 * `fontSize`), `grow` bigger till it fills it (never smaller), `auto` either way. Too wide
	 * counts as well as too tall: a long word, a longer translation. Defaults to `none`.
	 */
	textFit?: 'none' | 'shrink' | 'grow' | 'auto';
}

/**
 * Breakpoint-specific additions merged over a node's base `style` on every
 * resize. Structural stacking stays stable after mount, so `zIndex` belongs in
 * the base style; every geometry, layout, image and text property can adapt.
 */
export type UIResponsiveStyles = Partial<Record<Breakpoint, Partial<Omit<UIDeclarativeStyle, 'zIndex'>>>>;

/** React Native-like font weights accepted by declarative text styles. */
export type UIFontWeight = 'normal' | 'bold' | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';

/** Horizontal alignment accepted by declarative text styles. */
export type UITextAlign = 'left' | 'center' | 'right' | 'justify' | 'justify-left' | 'justify-right' | 'justify-center';

/** Immutable MSDF resources registered under a font-family name. */
export interface UIFontResource {
	/** Parsed BMFont/MSDF JSON, or its runtime URL. */
	family: FontJSON | string;
	/** URL of the matching MSDF atlas texture. */
	texture: string;
}

/** @deprecated Use `UIFontResource`; text appearance belongs in `UINode.style`. */
export type UIFontDefinition = UIFontResource;

/** Animation offset: number = pixels, percentage = fraction of the node's own size. */
export type UIAnimationPosition = number | `${number}%`;

/** Visual values that GSAP can read or write for a declarative node. */
export interface UIAnimationState {
	/** Background/image opacity from `0` to `1`. */
	opacity?: number;
	/** Uniform X/Y scale where `1` is the normal size. */
	scale?: number;
	/** Horizontal offset from the node's resolved layout position. */
	x?: UIAnimationPosition;
	/** Vertical offset from the node's resolved layout position. */
	y?: UIAnimationPosition;
	/** Z-axis rotation in radians. */
	rotation?: number;
	/** The whole subtree's opacity, children included (see the style's `groupOpacity`). */
	groupOpacity?: number;
}

/** One GSAP tween declared as serializable UI data. */
export interface UIAnimation {
	/** Optional starting values. Without `from`, animation starts at the current state. */
	from?: UIAnimationState;
	/** Target values applied by the animation. */
	to: UIAnimationState;
	/** Duration in seconds. Defaults to `0.3`. */
	duration?: number;
	/** Delay before playback in seconds. Defaults to `0`. */
	delay?: number;
	/** GSAP ease name, for example `'power2.out'` or `'back.out(1.5)'`. */
	ease?: string;
	/** Number of additional repeats. Use `-1` for an infinite animation. */
	repeat?: number;
	/** Reverse direction on every repeat. */
	yoyo?: boolean;
}

/** Optional callbacks supplied when an animation is started from logic. */
export interface UIAnimationPlaybackOptions {
	/** Called synchronously by GSAP after the final repeat completes. */
	onComplete?: () => void;
	/**
	 * Called when the animation is stopped or replaced (another animation on the
	 * same node, `stop()`, deactivation) before it completed. For a started
	 * animation exactly one of `onComplete` / `onInterrupt` runs.
	 */
	onInterrupt?: () => void;
}

/** Named animations available to `ui.animate(id, name)`. Custom names are allowed. */
export interface UIAnimations {
	/** Usually played when a node or panel is shown. */
	enter?: UIAnimation;
	/** Usually played before a node or panel is hidden. */
	exit?: UIAnimation;
	/** Explicit pointer-down feedback. Nothing is generated automatically. */
	press?: UIAnimation;
	/** Explicit pointer-release feedback, played after `press` and before the `press` event. */
	release?: UIAnimation;
	/** Optional ambient animation such as a pulse or floating loop. */
	idle?: UIAnimation;
	/** Additional project-specific animations such as `click`, `success` or `error`. */
	[ name: string ]: UIAnimation | undefined;
}

/** Built-in animation names with autocomplete, plus any project-specific name. */
export type UIAnimationPhase = 'enter' | 'exit' | 'press' | 'release' | 'idle' | ( string & {} );

/** Built-in node names with autocomplete. Custom registered component names are also accepted. */
export type UIComponentType = 'Panel' | 'Image' | 'Button' | 'Text' | 'Particles' | ( string & {} );

/** Controls whether a shader runs continuously or only after `playShader()`. */
export interface UIShaderPlayback {
	/** Starts the shader when UI mounts. Defaults to `true`. */
	autoplay?: boolean;
	/** Restarts local shader time after `duration`. Defaults to the `autoplay` value. */
	loop?: boolean;
	/** Playback length in seconds. A non-looping shader switches off after this time. */
	duration?: number;
}

/** Animated diagonal highlight moving horizontally across a component. */
export interface UIShineShader {
	/** Runtime name used by `ui.playShader(componentId, name)`. */
	name?: string;
	/** Local playback clock settings. */
	playback?: UIShaderPlayback;
	/** Selects the built-in moving highlight shader. */
	type: 'shine';
	/** Highlight color accepted by `THREE.Color`. Defaults to white. */
	color?: string | number;
	/** Highlight strength from `0` to `1`. Defaults to `0.65`. */
	opacity?: number;
	/** Stripe width as a fraction of the component width. Defaults to `0.16`. */
	width?: number;
	/** Stripe angle in degrees relative to vertical. Defaults to `20`. */
	angle?: number;
	/** Horizontal travel speed in component widths per second. Defaults to `0.7`. */
	speed?: number;
}

/** Smoothly flashes the complete component toward a chosen color. */
export interface UIBlinkShader {
	/** Runtime name used by `ui.playShader(componentId, name)`. */
	name?: string;
	/** Local playback clock settings. */
	playback?: UIShaderPlayback;
	/** Selects the built-in whole-component blinking shader. */
	type: 'blink';
	/** Flash color accepted by `THREE.Color`. Defaults to white. */
	color?: string | number;
	/** Maximum flash strength from `0` to `1`. Defaults to `0.25`. */
	opacity?: number;
	/** Number of complete flashes per second. Defaults to `1`. */
	speed?: number;
}

/** Fills a component from left to right or from bottom to top. */
export interface UIProgressShader {
	/** Runtime name used by `ui.setShaderProgress(componentId, name, value)`. */
	name: string;
	/** Progress shaders are active by default and do not require a playback duration. */
	playback?: UIShaderPlayback;
	/** Selects the built-in progress fill shader. */
	type: 'progress';
	/** Initial fill in the inclusive `0…1` range. Defaults to `0`. */
	value?: number;
	/** Horizontal fills left-to-right; vertical fills bottom-to-top. */
	direction?: 'horizontal' | 'vertical';
	/** Filled-area color accepted by `THREE.Color`. Defaults to white. */
	color?: string | number;
	/** Filled-area color blend from `0` to `1`. Defaults to `1`. */
	opacity?: number;
}

/** Values Three.js can upload to a custom shader uniform. */
export type UIShaderUniformValue = number | boolean | Color | Vector2 | Vector3 | Vector4 | Matrix3 | Matrix4 | Texture;

/** Mutable data passed to a custom shader's per-frame update callback. */
export interface UICustomShaderFrame {
	/** Time in seconds from the UI runtime clock. The same value is available in GLSL as `u_time`. */
	readonly time: number;
	/** Current responsive size of the component running the shader. */
	readonly size: UIResolvedSize;
	/** Custom uniforms. Assign to `.value` or mutate vector/color objects in place. */
	readonly uniforms: Record<string, { value: UIShaderUniformValue }>;
}

/** User-defined fragment effect applied after the component image/background is sampled. */
export interface UICustomShader {
	/** Runtime name used by `ui.playShader(componentId, name)`. */
	name?: string;
	/** Local playback clock settings. Custom GLSL can use `u_localTime` and `u_progress`. */
	playback?: UIShaderPlayback;
	/** Selects a custom shader effect. */
	type: 'custom';
	/**
	 * GLSL source defining `vec4 applyCustomShader(vec4 color, vec2 uv)`.
	 * Import a `.glsl` file with `?raw` to keep large shaders out of TypeScript.
	 * Component-local `uv`, `u_time`, and declared uniforms are available.
	 */
	fragment: string;
	/** Custom Three.js uniform values keyed by the exact names used in `fragment`. */
	uniforms?: Record<string, UIShaderUniformValue>;
	/** Optional per-frame uniform update for animated custom effects. */
	update?: (frame: UICustomShaderFrame) => void;
}

/** Built-in effects with short settings, or a fully custom GLSL effect. */
export type UIShader = UIShineShader | UIBlinkShader | UIProgressShader | UICustomShader;

/** One image region generated by the Three UI Vite atlas plugin. */
export interface UIAtlasImage {
	/** URL of the shared atlas texture. */
	readonly src: string;
	/** Original image width in pixels. */
	readonly width: number;
	/** Original image height in pixels. */
	readonly height: number;
	/** Normalized atlas rectangle: `[x, y, width, height]`. */
	readonly uv: readonly [number, number, number, number];
}

/** An image accepted by declarative UI nodes. */
export type UIImage = string | Texture | UIAtlasImage;

/** Runtime controls for the node that received a pointer event. */
export interface UIElement {
	/** Replaces this node's image. URL loading continues internally. */
	setImage(image: UIImage): void;
	/** Instantly switches this node to one of its preloaded image variants. */
	setVariant(variant: string): void;
	/** Updates this node's text content: plain, or in styled spans. */
	setText(text: UIText): void;
	/** Makes this node visible and plays its explicit `enter` animation. */
	show(): void;
	/** Plays this node's explicit `exit` animation and then hides it. */
	hide(): void;
	/** Starts one of this node's declared animations. */
	animate(name: UIAnimationPhase, options?: UIAnimationPlaybackOptions): void;
	/** Restarts a named shader with local time set to zero. */
	playShader(name: string): void;
	/** Stops and resets a named shader. */
	stopShader(name: string): void;
	/** Changes a named progress shader without rebuilding the component. */
	setShaderProgress(name: string, value: number): void;
}

/** UI operations available from declarative event callbacks. */
export interface UIEventController {
	/** Enables a subtree and plays its enter animation. */
	activate(id: string): void;
	/** Disables a subtree immediately, then plays its exit animation and removes it from rendering. */
	deactivate(id: string): void;
	/** Selects a keyboard-focusable node. */
	focus(id: string): void;
	/** Clears the current keyboard selection. */
	clearFocus(): void;
	/** Changes a named progress shader without rebuilding the component. */
	setShaderProgress(id: string, name: string, value: number): void;
	/** Starts a dynamic effect node such as `Particles`. */
	playEffect(id: string): void;
	/** Stops a dynamic effect and optionally clears its active visuals. */
	stopEffect(id: string, clear?: boolean): void;
	/** Shows a node and plays its `enter` animation. */
	show(id: string): void;
	/** Plays a node's `exit` animation, then stops rendering it. */
	hide(id: string): void;
	/** Plays a node's named animation; `false` when it has none by that name. */
	animate(id: string, name: UIAnimationPhase, options?: UIAnimationPlaybackOptions): boolean;
	/** Replaces a Text's content: plain, or in styled spans. */
	setText(id: string, text: UIText): void;
	/** Replaces a node's image: a URL, a Texture or an atlas region. */
	setImage(id: string, image: UIImage): void;
	/** Switches to one of a node's preloaded image variants. */
	setVariant(id: string, variant: string): void;
	/** Merges a patch into a node's style and lays its parent's subtree out again. */
	setStyle(id: string, patch: Partial<UINode['style']>): void;
	/** Restarts a named shader on one node. */
	playShader(id: string, name: string): void;
	/** Stops and resets a named shader on one node. */
	stopShader(id: string, name: string): void;
}

/** Information passed to interaction callbacks declared inside a component. */
export interface UIInteractionEvent {
	/** The node that received the event. Useful for local component logic without a global store. */
	readonly target: UIElement;
	/** Node whose callback is currently running. Differs from `target` for a bubbled keyboard event. */
	readonly currentTarget: UIElement;
	/** Controls the complete mounted UI without importing a global instance. */
	readonly ui: UIEventController;
}

/** Keyboard keys with autocomplete, while still allowing project-specific key values. */
export type UIKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'Enter' | 'Escape' | ( string & {} );

/** Keyboard event dispatched from the focused node and bubbled through its UI parents. */
export interface UIKeyboardEvent extends UIInteractionEvent {
	/** Browser `KeyboardEvent.key` value. */
	readonly key: UIKey;
	/** Prevents built-in arrow navigation or Enter confirmation. */
	preventDefault(): void;
	/** Stops this event before it reaches another UI parent. */
	stopPropagation(): void;
	/** Whether a callback disabled the built-in keyboard behavior. */
	readonly defaultPrevented: boolean;
}

/** Pointer interactions handled by the shared canvas event dispatcher. */
export interface UIEvents {
	/** Runs after release inside this node and after its explicit press animation has completed. */
	press?: (event: UIInteractionEvent) => void;
	/** Runs immediately when pointer-down hits this node. */
	pressStart?: (event: UIInteractionEvent) => void;
	/** Runs on pointer-up after a press started on this node, even when released outside. */
	pressEnd?: (event: UIInteractionEvent) => void;
	/** Runs once when the pointer enters this node. */
	pointerEnter?: (event: UIInteractionEvent) => void;
	/** Runs once when the pointer leaves this node. */
	pointerLeave?: (event: UIInteractionEvent) => void;
	/** Runs when this node becomes the active keyboard selection. */
	focus?: (event: UIInteractionEvent) => void;
	/** Runs when keyboard selection moves away from this node. */
	blur?: (event: UIInteractionEvent) => void;
	/** Runs for a key pressed while this node or one of its descendants has keyboard focus. */
	keyDown?: (event: UIKeyboardEvent) => void;
}

/** A fixed value or an inclusive random `[minimum, maximum]` range. */
export type UIParticleRange = number | readonly [number, number];

/** Mutable state shared by the particle simulator, custom callbacks and renderers. */
export interface UIParticle {
	/** Horizontal position in local UI pixels. */
	x: number;
	/** Vertical position in local UI pixels. */
	y: number;
	/** Horizontal velocity in UI pixels per second. */
	vx: number;
	/** Vertical velocity in UI pixels per second. */
	vy: number;
	/** Z-axis rotation in radians. */
	rotation: number;
	/** Rotation speed in radians per second. */
	angularVelocity: number;
	/** Rendered width in UI pixels. */
	width: number;
	/** Rendered height in UI pixels. */
	height: number;
	/** Current age in seconds. */
	age: number;
	/** Maximum age in seconds. */
	lifetime: number;
	/** Three.js color value used by the default renderer. */
	color: ColorRepresentation;
	/** Random phase available to oscillating and custom motion. */
	phase: number;
	/** Per-particle sway amplitude in UI pixels. */
	swayAmplitude: number;
	/** Per-particle sway speed in radians per second. */
	swaySpeed: number;
}

/** Information supplied while a particle is initialized. */
export interface UIParticleSpawnContext {
	/** Resolved emitter width in UI pixels. */
	readonly width: number;
	/** Resolved emitter height in UI pixels. */
	readonly height: number;
	/** Uniform random number in `[0, 1)`. */
	readonly random: () => number;
}

/** Per-frame information supplied to custom particle behavior. */
export interface UIParticleFrame {
	/** Clamped frame delta in seconds. */
	readonly delta: number;
	/** Runtime time in seconds. */
	readonly time: number;
	/** Resolved emitter width in UI pixels. */
	readonly width: number;
	/** Resolved emitter height in UI pixels. */
	readonly height: number;
}

/** Rendering adapter for custom particle visuals. The default uses one `InstancedMesh`. */
export interface UIParticleRenderer {
	/** Three.js object attached inside the declarative particle component. */
	readonly object: Object3D;
	/** Uploads the current packed active-particle list. */
	draw(particles: readonly UIParticle[]): void;
	/** Applies the UI stacking order to every renderable owned by this adapter. */
	setRenderOrder?(order: number): void;
	/** Releases renderer-owned GPU resources. */
	dispose(): void;
}

/** Creates a custom renderer while leaving emission and simulation to the framework. */
export type UIParticleRendererFactory = (capacity: number) => UIParticleRenderer;

/** Declarative configuration for an optimized, reusable UI particle emitter. */
export interface UIParticleOptions {
	/** Maximum simultaneously alive particles. Defaults to `128`. */
	capacity?: number;
	/** Particles emitted per second while playing. Defaults to `20`. */
	rate?: number;
	/** Starts emission immediately after mount. Defaults to `false`. */
	autoplay?: boolean;
	/** Lifetime in seconds. Number = fixed; tuple = random range. Defaults to `[4, 7]`. */
	lifetime?: UIParticleRange;
	/** Width in UI pixels. Number = fixed; tuple = random range. Defaults to `[8, 14]`. */
	size?: UIParticleRange;
	/** Height divided by width. Defaults to `[0.5, 1.3]`. */
	aspectRatio?: UIParticleRange;
	/** Initial horizontal velocity in UI pixels per second. Defaults to `[-30, 30]`. */
	velocityX?: UIParticleRange;
	/** Initial vertical velocity in UI pixels per second. Defaults to `[-180, -90]`. */
	velocityY?: UIParticleRange;
	/** Constant horizontal acceleration in UI pixels per second squared. Defaults to `0`. */
	accelerationX?: number;
	/** Constant vertical acceleration in UI pixels per second squared. Defaults to `-90`. */
	accelerationY?: number;
	/** Initial rotation in radians. Defaults to `[0, 2π]`. */
	rotation?: UIParticleRange;
	/** Rotation velocity in radians per second. Defaults to `[-4, 4]`. */
	angularVelocity?: UIParticleRange;
	/** Random colors used by the default renderer. */
	colors?: readonly ColorRepresentation[];
	/** Spawn region inside the resolved box. Defaults to `top`. */
	spawn?: 'top' | 'bottom' | 'center' | 'area';
	/** Horizontal sine-wave amplitude in UI pixels. Defaults to `0`. */
	swayAmplitude?: UIParticleRange;
	/** Horizontal sine-wave speed in radians per second. Defaults to `0`. */
	swaySpeed?: UIParticleRange;
	/** Mutates a newly initialized particle for project-specific emission behavior. */
	onSpawn?: (particle: UIParticle, context: UIParticleSpawnContext) => void;
	/** Mutates an alive particle after built-in physics on every frame. */
	onUpdate?: (particle: UIParticle, frame: UIParticleFrame) => void;
	/** Optional custom visual backend for sprites, shaders, atlas regions or instanced models. */
	renderer?: UIParticleRendererFactory;
}

/** One node in a declarative mesh-UI tree. */
export interface UINode {
	/** Component implementation to create: `Panel`, `Image`, `Button`, or a registered custom type. */
	type: UIComponentType;
	/** Stable runtime identifier used by `show`, `animate`, `setImage`, `onPress`, and state bindings. */
	id?: string;
	/** Responsive layout and visual properties for this node. */
	style?: UIDeclarativeStyle;
	/** Breakpoint overrides automatically reapplied on every viewport resize. */
	responsive?: UIResponsiveStyles;
	/** Initial image URL or an already-created Three.js texture. */
	image?: UIImage;
	/** Initial text content for an opt-in declarative text backend: plain, or in styled spans. */
	text?: UIText;
	/** Particle simulation used by a `Particles` component. */
	particles?: UIParticleOptions;
	/** @deprecated Use `style.fontFamily`. */
	font?: string | UIFontResource;
	/** Named images preloaded during mount and switched synchronously with `setVariant`. */
	variants?: Record<string, UIImage>;
	/** Initial Object3D visibility. No show/hide animation is implied. Defaults to `true`. */
	visible?: boolean;
	/** Includes this node in arrow-key spatial navigation. Defaults to `false`. */
	focusable?: boolean;
	/**
	 * How far past its edges a tap still hits it, design px: one number for every side, or each
	 * side its own (as React Native's). Small buttons on a phone want 10–20. Where two overlap,
	 * the one drawn on top wins.
	 */
	hitSlop?: number | { top?: number; right?: number; bottom?: number; left?: number };
	/** While rendered, blocks pointer and keyboard interaction with nodes outside this subtree. */
	modal?: boolean;
	/** Global control that remains interactive while a modal is rendered. */
	modalExempt?: boolean;
	/** Named GSAP animations. They run only when input or game logic requests them. */
	animation?: UIAnimations;
	/** Optional real-time shader effect rendered inside this component's background. */
	/** One shader effect, or several effects applied in array order. */
	shader?: UIShader | readonly UIShader[];
	/** Nested nodes. Their order also defines front-to-back hit-test priority. */
	children?: UINode[];
	/** Pointer callbacks grouped in one visible place. One shared canvas listener dispatches them. */
	events?: UIEvents;
}

/** Width and height resolved by the layout engine. */
export interface UIResolvedSize {
	/** Resolved width in UI pixels. */
	w: number;
	/** Resolved height in UI pixels. */
	h: number;
}

/** Read-only runtime view of a mounted declarative node. */
export interface UIRuntimeNode {
	/** Original descriptor used to create the node. */
	readonly descriptor: UINode;
	/** Underlying Three.js mesh-UI Block. */
	readonly block: Block;
	/** Parent runtime node, or `null` for the root. */
	readonly parent: UIRuntimeNode | null;
	/** Mounted child nodes. */
	readonly children: UIRuntimeNode[];
	/** Current resolved layout size. */
	readonly size: UIResolvedSize;
}

export interface UIComponentFactoryContext {
	/** Descriptor currently being converted to a Three.js UI object. */
	descriptor: UINode;
}

/** Factory registered for a custom declarative `type`. */
export type UIComponentFactory = (context: UIComponentFactoryContext) => Block;

/** Frame data delivered to dynamic registered UI components. */
export interface UIComponentFrame {
	readonly delta: number;
	readonly time: number;
	readonly viewport: UIViewport;
}

/** Optional hooks implemented by dynamic custom Blocks such as particle systems. */
export interface UIComponentLifecycle {
	/** Advances component-owned simulation. */
	onUIFrame?(frame: UIComponentFrame): void;
	/** Receives the resolved node size after responsive layout. */
	onUIResize?(size: UIResolvedSize, viewport: UIViewport): void;
	/** Receives the final UI render order. */
	onUIRenderOrder?(order: number): void;
	/** Starts a component-specific effect. */
	onUIPlay?(): void;
	/** Stops a component-specific effect and optionally clears existing visuals. */
	onUIStop?(clear?: boolean): void;
	/** Releases component-owned resources before the declarative tree is destroyed. */
	onUIDispose?(): void;
	/** Pointer-down hit this component: show its pressed visual. */
	onUIPress?(): void;
	/** The press on this component ended (released, cancelled or disabled). */
	onUIRelease?(): void;
}

/** Resolved node data passed to an animation driver. */
export interface UIAnimationContext {
	/** Mesh UI object being animated. */
	block: Block;
	/** Node size used to resolve percentage animation offsets. */
	size: UIResolvedSize;
	/** Layout X position to which animation offsets are added. */
	baseX: number;
	/** Layout Y position to which animation offsets are added. */
	baseY: number;
	/** Normalized pivot kept fixed while scale and rotation change. */
	transformOrigin?: UIAnchorPoint;
	/**
	 * What the background's opacity is of the node's animated `opacity` (style.backgroundOpacity;
	 * `0` for a Text without a background). Defaults to `1`.
	 */
	backgroundOpacity?: number;
}

/** Pluggable animation backend used by `UIRoot`. */
export interface UIAnimationDriver {
	/** Starts an animation immediately. */
	play(context: UIAnimationContext, animation: UIAnimation, options?: UIAnimationPlaybackOptions): unknown;
	/** Applies animation values immediately without a tween. */
	apply(context: UIAnimationContext, state: UIAnimationState): void;
	/**
	 * Stops active animations for a block. Drivers should report each stopped,
	 * unfinished animation through its `onInterrupt` option; UIRoot also has a
	 * fallback for drivers that do not.
	 */
	stop(block: Block): void;
	/**
	 * Optional: the node's layout base or size changed (responsive resize).
	 * Running animations must keep playing relative to the new base.
	 */
	rebase?(context: UIAnimationContext): void;
	/** Optional: releases all per-block driver state (UI destroyed). */
	dispose?(): void;
}

/** Low-level options for mounting a `UIRoot` into an existing scene. */
export interface UIMountOptions {
	/** Initial responsive viewport. */
	viewport: UIViewport;
	/** Optional loader used for image URLs, useful for caching or tests. */
	textureLoader?: TextureLoader;
	/** Optional animation backend. Defaults to the GSAP driver. */
	animationDriver?: UIAnimationDriver;
}

/** Low-level mounted UI API. Most applications should use `UIRuntime`. */
export interface MountedUI {
	/** Builds the node tree and loads all declared images. */
	mount(scene: Scene, options: UIMountOptions): Promise<MountedUI>;
	/** Recalculates the complete responsive layout. */
	resize(viewport: UIViewport): void;
	/** Updates real-time shader uniforms. Time is expressed in seconds. */
	updateShaders(timeSeconds: number): void;
	/** Advances dynamic custom components. */
	updateComponents(frame: UIComponentFrame): void;
	/** Restarts a named shader on one node. */
	playShader(id: string, name: string): void;
	/** Pauses a named shader at its current local time. */
	pauseShader(id: string, name: string): void;
	/** Continues a paused named shader. */
	resumeShader(id: string, name: string): void;
	/** Stops and resets a named shader. */
	stopShader(id: string, name: string): void;
	/** Changes a named progress shader without rebuilding the component. */
	setShaderProgress(id: string, name: string, value: number): void;
	/** Starts a dynamic effect node such as `Particles`. */
	playEffect(id: string): void;
	/** Stops a dynamic effect and optionally clears active visuals. */
	stopEffect(id: string, clear?: boolean): void;
	/** Plays every declared `enter` and `idle` animation. */
	enter(): void;
	/** Plays every declared `exit` animation. */
	exit(): void;
	/** Plays one named animation. Returns `false` when the id or animation is missing. */
	animate(id: string, phase: UIAnimationPhase, options?: UIAnimationPlaybackOptions): boolean;
	/** Makes a node visible and plays its declared `enter` animation, if present. */
	show(id: string): void;
	/** Plays `exit`, then hides the node. Without `exit`, hides immediately. */
	hide(id: string): void;
	/** Enables a component subtree, makes it visible, and plays `enter`. */
	activate(id: string): void;
	/** Disables input immediately, plays `exit`, then stops and removes the subtree from rendering. */
	deactivate(id: string): void;
	/** Replaces a node image. URL loading continues internally without blocking the caller. */
	setImage(id: string, image: UIImage): void;
	/** Switches to a named image declared in `variants`. */
	setVariant(id: string, variant: string): void;
	/** Updates the `content` property of a registered text component: plain, or in styled spans. */
	setText(id: string, text: UIText): void;
	/** Registers a handler without putting game logic in the layout descriptor. */
	onPress(id: string, handler: () => void): void;
	/** Selects a focusable node and dispatches blur/focus callbacks. */
	focus(id: string): void;
	/** Clears keyboard focus. */
	clearFocus(): void;
	/** Dispatches a keyboard key and runs built-in arrows/Enter behavior. */
	keyDown(key: UIKey): boolean;
	/** Routes pointer-down coordinates in centered orthographic UI space. */
	pointerDown(x: number, y: number): boolean;
	/** Updates pointer hover state in centered orthographic UI space. */
	pointerMove(x: number, y: number): boolean;
	/** Routes pointer-up coordinates in centered orthographic UI space. */
	pointerUp(x: number, y: number): boolean;
	/** Finds a mounted node by its descriptor id. */
	find(id: string): UIRuntimeNode | undefined;
	/** Removes objects, active animations and textures owned by this root. */
	destroy(): void;
}
