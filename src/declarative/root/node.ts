/**
 * A node of the declarative tree as UIRoot keeps it, and the small helpers about nodes that
 * layout, input and the root share.
 */
import type { Material, Texture } from 'three';
import type Block from '../../components/Block.js';
import type { UIShadow } from '../shadow.js';
import type {
	UIAnimation, UIAnchorPoint, UIAnchorValue, UIAtlasImage, UIComponentLifecycle, UIDeclarativeStyle, UIImage, UIKey,
	UINode, UIResolvedSize, UIRuntimeNode, UIText, UIViewport,
} from '../types.js';

export interface ResolvedImage {
	texture: Texture;
	width?: number;
	height?: number;
	uv: readonly [number, number, number, number];
}

export interface InternalNode extends UIRuntimeNode {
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
export interface GroupPart {
	backgroundUniforms?: { u_opacity: { value: number }; u_borderOpacity: { value: number } };
	textUniforms?: { u_opacity: { value: number } };
}

export const RENDER_ORDER_STRIDE = 1_000_000;

const TRANSFORM_ORIGINS: Record<Exclude<UIAnchorValue, UIAnchorPoint>, UIAnchorPoint> = {
	'top-left': { x: 0, y: 0 }, top: { x: 0.5, y: 0 }, 'top-right': { x: 1, y: 0 },
	left: { x: 0, y: 0.5 }, center: { x: 0.5, y: 0.5 }, right: { x: 1, y: 0.5 },
	'bottom-left': { x: 0, y: 1 }, bottom: { x: 0.5, y: 1 }, 'bottom-right': { x: 1, y: 1 },
};

export function transformOrigin(value: UIAnchorValue | undefined): UIAnchorPoint {

	return typeof value === 'string' ? TRANSFORM_ORIGINS[ value ] : value ?? TRANSFORM_ORIGINS.center;

}

export function compareStack(a: InternalNode, b: InternalNode): number {

	return a.stackZ - b.stackZ || a.order - b.order;

}

export function disableDepth(material: Material | Material[]): void {

	for ( const item of Array.isArray( material ) ? material : [ material ] ) {

		item.depthTest = false;
		item.depthWrite = false;

	}

}

export function componentLifecycle(block: Block): UIComponentLifecycle {

	return block as unknown as UIComponentLifecycle;

}

/** Press visuals: the `onUIPress`/`onUIRelease` hooks, else a Button-like `press()`/`release()` pair. */
export function setPressVisual(block: Block, pressed: boolean): void {

	const target = block as unknown as UIComponentLifecycle & { press?: unknown; release?: unknown };
	if ( target.onUIPress || target.onUIRelease ) {

		if ( pressed ) target.onUIPress?.();
		else target.onUIRelease?.();

	} else if ( typeof target.press === 'function' && typeof target.release === 'function' ) {

		( pressed ? target.press : target.release ).call( block );

	}

}

/** Seconds an animation needs to finish, `Infinity` for an endless repeat. */
export function animationSeconds(animation: UIAnimation | undefined): number {

	if ( !animation ) return 0;
	const repeat = animation.repeat ?? 0;
	if ( repeat < 0 ) return Number.POSITIVE_INFINITY;
	return ( animation.delay ?? 0 ) + ( animation.duration ?? 0.3 ) * ( repeat + 1 );

}

/** Grace added to the press/release durations before a stuck interaction is abandoned. */
export const PRESS_SETTLE_GRACE = 0.5;

export function nowSeconds(): number {

	return performance.now() / 1000;

}

export interface PressInteraction {
	node: InternalNode;
	released: boolean;
	inside: boolean;
	completed: boolean;
	releasing: boolean;
	/** Time after which a released interaction no longer blocks input (driver never settled it). */
	deadline: number;
}

export function imageSize(texture: Texture): { w: number; h: number; aspect: number } | undefined {

	const image = texture.image as { width?: number; height?: number } | undefined;
	const w = image?.width ?? 0;
	const h = image?.height ?? 0;
	return w > 0 && h > 0 ? { w, h, aspect: w / h } : undefined;

}

export function isAtlasImage(image: UIImage): image is UIAtlasImage {

	return typeof image === 'object' && !( image as Texture ).isTexture && 'src' in image && 'uv' in image;

}

/** Same content: the same string, or spans with the same text and style. */
export function sameText(a: UIText | undefined, b: UIText): boolean {

	if ( typeof a === 'string' || typeof b === 'string' || !a ) return a === b;
	return a.length === b.length && a.every( ( span, index ) => span.text === b[ index ]!.text && JSON.stringify( span.style ?? {} ) === JSON.stringify( b[ index ]!.style ?? {} ) );

}

/** A node and everything under it, depth first. */
export function subtree(node: InternalNode, out: InternalNode[] = []): InternalNode[] {

	out.push( node );
	for ( const child of node.children ) subtree( child, out );
	return out;

}

export function hasPointerEvents(node: UINode): boolean {

	const events = node.events;
	return Boolean( node.focusable || events?.press || events?.pressStart || events?.pressEnd || events?.pointerEnter || events?.pointerLeave );

}

export function isArrowKey(key: UIKey): key is 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' {

	return key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight';

}
