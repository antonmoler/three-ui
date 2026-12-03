import { Plane, Vector3, type BufferGeometry, type Material, type Object3D, type Color, type Texture } from 'three';

import FontLibrary from './FontLibrary.js';
import UpdateManager, { type UpdatableComponent } from './UpdateManager.js';

import DEFAULTS from '../../utils/Defaults.js';
import { paddingOf, type Edged } from '../../utils/block-layout/Edges';
import type { Constructor } from '../../utils/mix';
import type { FontJSON } from './font-types';

export interface BackgroundShaderPlayback {
	name?: string;
	autoplay: boolean;
	loop: boolean;
	duration?: number;
	active: boolean;
	paused: boolean;
	startedAt?: number;
	elapsed: number;
}

export interface BackgroundShineShader {
	type: 'shine';
	playback: BackgroundShaderPlayback;
	color: Color;
	opacity: number;
	width: number;
	angle: number;
	speed: number;
}

export interface BackgroundBlinkShader {
	type: 'blink';
	playback: BackgroundShaderPlayback;
	color: Color;
	opacity: number;
	speed: number;
}

export interface BackgroundProgressShader {
	type: 'progress';
	playback: BackgroundShaderPlayback;
	value: number;
	direction: 'horizontal' | 'vertical';
	color: Color;
	opacity: number;
}

export interface BackgroundCustomShader {
	type: 'custom';
	playback: BackgroundShaderPlayback;
	fragment: string;
	uniforms: Record<string, { value: unknown }>;
	update?: (time: number, uniforms: Record<string, { value: unknown }>) => void;
}

export type BackgroundShader = BackgroundShineShader | BackgroundBlinkShader | BackgroundProgressShader | BackgroundCustomShader;
export type BackgroundShaderStack = BackgroundShader | readonly BackgroundShader[];

/**
 * Every option `set()` (and the constructor, transitively) can assign onto a
 * component — spans all mixins' concerns (Block/Text/InlineBlock all funnel
 * through this same dynamic assignment switch), so it's intentionally one
 * flat bag rather than per-mixin option types.
 */
export interface MeshUIOptions {
	// (Aliased as `BlockOptions` below — this is the name used throughout the
	// library's own source; `BlockOptions` is exported for consumers, matching
	// the name the original npm package's own stub types shipped it under.)
	content?: string;
	fontSize?: number;
	fontKerning?: string;
	breakOn?: string;
	whiteSpace?: string;
	bestFit?: string;
	width?: number;
	height?: number;
	/** Spacing inside every side; `paddingTop` and the rest override one side. */
	padding?: number;
	paddingTop?: number;
	paddingRight?: number;
	paddingBottom?: number;
	paddingLeft?: number;
	letterSpacing?: number;
	interLine?: number;
	/** Spacing outside every side, in a flex parent; `marginTop` and the rest override one side. */
	margin?: number;
	marginTop?: number;
	marginRight?: number;
	marginBottom?: number;
	marginLeft?: number;
	/**
	 * What of its text a block places by `justifyContent`: its line boxes (`'line'`, the default),
	 * or its capitals (`'cap'`): centred, they look centred, whatever room the font leaves above them.
	 */
	textBoxEdge?: 'line' | 'cap';
	/** Space between consecutive flex children along `contentDirection` (not before the first or after the last). */
	gap?: number;
	contentDirection?: string;
	/** `'wrap'`: children that don't fit along `contentDirection` go on further lines, `gap` apart. Default `'nowrap'`. */
	flexWrap?: 'nowrap' | 'wrap';
	justifyContent?: string;
	alignContent?: string;
	alignItems?: string;
	textAlign?: string;
	textType?: string;
	fontColor?: Color;
	fontOpacity?: number;
	fontWeight?: number;
	fontOutlineWidth?: number;
	/** Extra shader dilation of the outline in font-atlas texels. */
	fontOutlineExpand?: number;
	fontOutlineColor?: Color;
	fontSupersampling?: boolean;
	offset?: number;
	backgroundColor?: Color;
	backgroundOpacity?: number;
	backgroundTexture?: Texture;
	backgroundUV?: readonly [number, number, number, number];
	backgroundShader?: BackgroundShaderStack;
	/** `stretch`, `contain`, `cover`, or `slice` (9-slice by `backgroundSlice`). */
	backgroundSize?: string;
	/**
	 * With `backgroundSize: 'slice'`: how far in from its top, right, bottom and left edge the
	 * texture's corners end, in texture pixels (one number: all four). Corners keep their size,
	 * edges stretch one way, the middle both.
	 */
	backgroundSlice?: number | [ number, number, number, number ];
	/** How big a sliced texture's corners come out: units per texture pixel. Defaults to `1`. */
	backgroundSliceScale?: number;
	borderRadius?: number | number[];
	borderWidth?: number;
	borderColor?: Color;
	borderOpacity?: number;
	hiddenOverflow?: boolean;
	fontFamily?: string | FontJSON;
	/** The MSDF atlas: a loaded Texture, or the URL (or `FontLibrary.addFont` name) to load it from. */
	fontTexture?: Texture | string;
	[ key: string ]: unknown;
}

/** Alias for `MeshUIOptions` under the name the original npm package's stub
 *  types (and this project's own app code) expect. */
export type BlockOptions = MeshUIOptions;

/** Everything the `MeshUIComponent` mixin adds to `this` — the base every
 *  other mixin (BoxComponent/InlineComponent/MaterialManager/InlineManager/
 *  TextManager) is composed on top of, so its members are widely depended on. */
export interface MeshUIComponentInstance extends Object3D, MeshUIOptions {
	states: Record<string, { attributes?: MeshUIOptions; onSet?: () => void }>;
	currentState: string | undefined;
	isUI: true;
	autoLayout: boolean;

	// duck-typing flags owned by sibling mixins/final classes, but read here
	isBlock?: boolean;
	isBoxComponent?: boolean;
	isInline?: boolean;
	isText?: boolean;
	isInlineBlock?: boolean;
	// NOTE: `parseParams`/`updateLayout`/`updateInner` are deliberately NOT
	// declared here — they're added by Block/Text/InlineBlock's own
	// class bodies, not by this mixin. Wherever this file passes `this` to
	// UpdateManager (which needs those methods), it casts to
	// `UpdatableComponent` at that call site instead of widening this type.

	childrenUIs: MeshUIComponentInstance[];
	childrenBoxes: MeshUIComponentInstance[];
	childrenTexts: MeshUIComponentInstance[];
	childrenInlines: MeshUIComponentInstance[];

	parentUI: MeshUIComponentInstance | null;
	/** Real Object3D parent — same object as `parentUI` when that parent is a UI component. */
	parent: Object3D | null;

	getClippingPlanes(): Plane[];
	getHighestParent(): MeshUIComponentInstance;
	_getProperty(propName: string): unknown;

	getFontSize(): number;
	getFontKerning(): string;
	getLetterSpacing(): number;
	getFontTexture(): Texture;
	getFontFamily(): string | FontJSON | null;
	getBreakOn(): string;
	getWhiteSpace(): string;
	getTextAlign(): string;
	getTextType(): string;
	getFontColor(): Color;
	getFontSupersampling(): boolean;
	getFontOpacity(): number;
	getFontWeight(): number;
	getFontOutlineWidth(): number;
	getFontOutlineExpand(): number;
	getFontOutlineColor(): Color;
	getFontPXRange(): number;
	getBorderRadius(): number | number[];
	getBorderWidth(): number;
	getBorderColor(): Color;
	getBorderOpacity(): number;

	getContainer(): unknown;
	getParentsNumber(i?: number): number;

	getBackgroundOpacity(): number;
	getBackgroundColor(): Color;
	getBackgroundTexture(): Texture;
	getBackgroundUV(): readonly [number, number, number, number];
	getBackgroundShader(): BackgroundShaderStack | undefined;
	/** @deprecated */
	getAlignContent(): string;
	getAlignItems(): string;
	getContentDirection(): string;
	getGap(): number;
	getFlexWrap(): string;
	getJustifyContent(): string;
	getInterLine(): number;
	getOffset(): number;
	getBackgroundSize(): string;
	getHiddenOverflow(): boolean;
	getBestFit(): string;

	_rebuildChildrenLists(): void;
	_rebuildParentUI(): void;

	update(updateParsing?: boolean, updateLayout?: boolean, updateInner?: boolean): void;
	onAfterUpdate(): void;

	_updateFontFamily(font: string | FontJSON): void;
	_updateFontTexture(texture: Texture): void;

	set(options: MeshUIOptions): void;

	setupState(options: { state: string; attributes?: MeshUIOptions; onSet?: () => void }): void;
	setState(state: string): void;

	clear(): this;
}

/**

Job:
- Set this component attributes and call updates accordingly
- Getting this component attribute, from itself or from its parents
- Managing this component's states

This is the core module of three-mesh-ui. Every component is composed with it.
It owns the principal public methods of a component : set, setupState and setState.

 */
/** set()'s change test: loose equality, and colors compared by value (a new Color of the same value is no change). */
function sameValue(current: unknown, next: unknown): boolean {

	// eslint-disable-next-line eqeqeq
	if ( current == next ) return true;
	const a = current as Color | null | undefined;
	const b = next as Color | null | undefined;
	return !!( a && b && a.isColor && b.isColor && a.equals( b ) );

}

/** Whether an object is a three-ui component (Block, Text, InlineBlock…). */
export function isUIComponent(object: Object3D | null | undefined): object is MeshUIComponentInstance {

	return ( object as { isUI?: unknown } | null | undefined )?.isUI === true;

}

/** The UI components among `children`, and only those `flag` marks, if given. */
function uiChildren(children: readonly Object3D[], flag?: 'isBoxComponent' | 'isInline' | 'isText'): MeshUIComponentInstance[] {

	const out: MeshUIComponentInstance[] = [];
	for ( const child of children ) if ( isUIComponent( child ) && ( !flag || child[ flag ] ) ) out.push( child );
	return out;

}

/**
 * A component as the whole its final class makes of it: the mixins composed on top of this one
 * (BoxComponent, InlineManager, MaterialManager…) and the update hooks UpdateManager calls are
 * not in this mixin's own type. The one place that says so.
 */
function asInstance(component: object): MeshUIComponentInstance & UpdatableComponent {

	return component as unknown as MeshUIComponentInstance & UpdatableComponent;

}

export default function MeshUIComponent<TBase extends Constructor<Object3D>>(Base: TBase): TBase & Constructor<MeshUIComponentInstance> {

	// Not `implements MeshUIComponentInstance` — that interface carries
	// MeshUIOptions' index signature (for arbitrary `set()` option keys),
	// which TS requires a literal `implements` target to also declare on
	// the class itself. The `declare` fields below already give every
	// method in this class real typing for its own `this.x` accesses; the
	// return statement at the bottom asserts the final shape instead.
	class MeshUIComponentMixin extends Base {

		declare states: MeshUIComponentInstance[ 'states' ];
		declare currentState: string | undefined;
		declare isUI: true;
		declare autoLayout: boolean;

		declare childrenUIs: MeshUIComponentInstance[];
		declare childrenBoxes: MeshUIComponentInstance[];
		declare childrenTexts: MeshUIComponentInstance[];
		declare childrenInlines: MeshUIComponentInstance[];

		declare parentUI: MeshUIComponentInstance | null;

		// Set by sibling mixins/final classes (BoxComponent/InlineComponent/
		// Block/Text/InlineBlock), never by this one — declared here only so
		// this class's own methods can read them via `this`.
		declare isBlock?: boolean;
		declare isBoxComponent?: boolean;
		declare isInline?: boolean;
		declare isText?: boolean;
		declare isInlineBlock?: boolean;

		/** The options the getters below read (set by set(), unknown keys and all). */
		declare backgroundOpacity?: MeshUIOptions[ 'backgroundOpacity' ];
		declare backgroundColor?: MeshUIOptions[ 'backgroundColor' ];
		declare backgroundTexture?: MeshUIOptions[ 'backgroundTexture' ];
		declare backgroundUV?: MeshUIOptions[ 'backgroundUV' ];
		declare backgroundShader?: MeshUIOptions[ 'backgroundShader' ];
		declare alignContent?: MeshUIOptions[ 'alignContent' ];
		declare alignItems?: MeshUIOptions[ 'alignItems' ];
		declare contentDirection?: MeshUIOptions[ 'contentDirection' ];
		declare gap?: MeshUIOptions[ 'gap' ];
		declare flexWrap?: MeshUIOptions[ 'flexWrap' ];
		declare justifyContent?: MeshUIOptions[ 'justifyContent' ];
		declare interLine?: MeshUIOptions[ 'interLine' ];
		declare offset?: MeshUIOptions[ 'offset' ];
		declare backgroundSize?: MeshUIOptions[ 'backgroundSize' ];
		declare hiddenOverflow?: MeshUIOptions[ 'hiddenOverflow' ];
		declare bestFit?: MeshUIOptions[ 'bestFit' ];
		declare fontFamily?: MeshUIOptions[ 'fontFamily' ];
		declare fontTexture?: MeshUIOptions[ 'fontTexture' ];

		/** The fontFamily / fontTexture last passed to set(): loaded once, not on every set(). */
		declare _fontFamilySource?: string | FontJSON;
		declare _fontTextureSource?: Texture | string;

		constructor(...args: any[]) {

			super( ...args );

			this.states = {};
			this.currentState = undefined;
			this.isUI = true;
			this.autoLayout = true;

			// children
			this.childrenUIs = [];
			this.childrenBoxes = [];
			this.childrenTexts = [];
			this.childrenInlines = [];

			// parents
			this.parentUI = null;
			// update parentUI when this component will be added or removed
			this.addEventListener( 'added', this._rebuildParentUI );
			this.addEventListener( 'removed', this._rebuildParentUI );
		}

		/////////////
		/// GETTERS
		/////////////

		getClippingPlanes(): Plane[] {

			const planes: Plane[] = [];

			if ( this.parentUI ) {

				if ( this.isBlock && this.parentUI.getHiddenOverflow() ) {

					const parentBox = this.parentUI as unknown as Edged & { getHeight(): number; getWidth(): number };
					const halfHeight = parentBox.getHeight() / 2, halfWidth = parentBox.getWidth() / 2;

					// Its content box: each side in by that side's padding.
					const newPlanes = [
						new Plane( new Vector3( 0, 1, 0 ), halfHeight - paddingOf( parentBox, 'Bottom' ) ),
						new Plane( new Vector3( 0, -1, 0 ), halfHeight - paddingOf( parentBox, 'Top' ) ),
						new Plane( new Vector3( 1, 0, 0 ), halfWidth - paddingOf( parentBox, 'Left' ) ),
						new Plane( new Vector3( -1, 0, 0 ), halfWidth - paddingOf( parentBox, 'Right' ) )
					];

					newPlanes.forEach( plane => {

						plane.applyMatrix4( this.parent!.matrixWorld );

					} );

					planes.push( ...newPlanes );

				}

				if ( this.parentUI.parentUI ) {

					planes.push( ...this.parentUI.getClippingPlanes() );

				}

			}

			return planes;

		}

		/** Get the highest parent of this component (the parent that has no parent on top of it) */
		getHighestParent(): MeshUIComponentInstance {

			if ( !this.parentUI ) {

				return asInstance( this );

			}

			return this.parentUI.getHighestParent();


		}

		/**
		 * look for a property in this object, and if does not find it, find in parents or return default value
		 * @private
		 */
		_getProperty(propName: string): unknown {

			const self = this as unknown as Record<string, unknown>;

			if ( self[ propName ] === undefined && this.parentUI ) {

				return this.parentUI._getProperty( propName );

			} else if ( self[ propName ] !== undefined ) {

				return self[ propName ];

			}

			return ( DEFAULTS as unknown as Record<string, unknown> )[ propName ];

		}

		//

		getFontSize(): number {

			return this._getProperty( 'fontSize' ) as number;

		}

		getFontKerning(): string {

			return this._getProperty( 'fontKerning' ) as string;

		}

		getLetterSpacing(): number {

			return this._getProperty( 'letterSpacing' ) as number;

		}

		getFontTexture(): Texture {

			// own or inherited; the default texture when no ancestor has one yet (DEFAULTS has
			// no `fontTexture` key, so a plain _getProperty lookup ended on undefined)
			for ( let node: MeshUIComponentInstance | null = asInstance( this ); node; node = node.parentUI ) {

				// Loaded by then (set() hands a URL to FontLibrary, which sets the Texture).
				const texture = node.fontTexture as Texture | undefined;
				if ( texture !== undefined ) return texture;

			}

			return DEFAULTS.getDefaultTexture();

		}

		getFontFamily(): string | FontJSON | null {

			return this._getProperty( 'fontFamily' ) as string | FontJSON | null;

		}

		getBreakOn(): string {

			return this._getProperty( 'breakOn' ) as string;

		}

		getWhiteSpace(): string {

			return this._getProperty( 'whiteSpace' ) as string;

		}

		getTextAlign(): string {

			return this._getProperty( 'textAlign' ) as string;

		}

		getTextType(): string {

			return this._getProperty( 'textType' ) as string;

		}

		getFontColor(): Color {

			return this._getProperty( 'fontColor' ) as Color;

		}


		getFontSupersampling(): boolean {

			return this._getProperty( 'fontSupersampling' ) as boolean;

		}

		getFontOpacity(): number {

			return this._getProperty( 'fontOpacity' ) as number;

		}

		getFontWeight(): number {

			return this._getProperty( 'fontWeight' ) as number;

		}

		getFontOutlineWidth(): number {

			return this._getProperty( 'fontOutlineWidth' ) as number;

		}

		getFontOutlineExpand(): number {

			return this._getProperty( 'fontOutlineExpand' ) as number;

		}

		getFontOutlineColor(): Color {

			return this._getProperty( 'fontOutlineColor' ) as Color;

		}

		/**
		 * The font atlas's distance range in pixels: fontPXRange when set on this
		 * component or a parent, else the font's own (BMFont `distanceField`, as
		 * msdfFontPlugin writes it), else the default. The shader's edge width is
		 * worked out from it: a wrong one blurs or hardens every edge.
		 */
		getFontPXRange(): number {

			for ( let node: MeshUIComponentInstance | null = asInstance( this ); node; node = node.parentUI ) {

				const own = node.fontPXRange;
				if ( own !== undefined ) return own as number;

			}
			const font = this.getFontFamily();
			const range = typeof font === 'object' ? ( font as { distanceField?: { distanceRange?: number } } | null )?.distanceField?.distanceRange : undefined;
			return typeof range === 'number' && range > 0 ? range : DEFAULTS.fontPXRange;

		}

		getBorderRadius(): number | number[] {

			return this._getProperty( 'borderRadius' ) as number | number[];

		}

		getBorderWidth(): number {

			return this._getProperty( 'borderWidth' ) as number;

		}

		getBorderColor(): Color {

			return this._getProperty( 'borderColor' ) as Color;

		}

		getBorderOpacity(): number {

			return this._getProperty( 'borderOpacity' ) as number;

		}

		/// SPECIALS

		/** return the first parent with a 'threeOBJ' property */
		getContainer(): unknown {

			const self = this as unknown as { threeOBJ?: unknown };

			if ( !self.threeOBJ && this.parent ) {

				return ( this.parent as unknown as MeshUIComponentInstance ).getContainer();

			} else if ( self.threeOBJ ) {

				return this;

			}

			return DEFAULTS.container;


		}

		/** Get the number of UI parents above this elements (0 if no parent) */
		getParentsNumber(i?: number): number {

			i = i || 0;

			if ( this.parentUI ) {

				return this.parentUI.getParentsNumber( i + 1 );

			}

			return i;

		}

		////////////////////////////////////
		/// GETTERS WITH NO PARENTS LOOKUP
		////////////////////////////////////

		getBackgroundOpacity(): number {

			return ( !this.backgroundOpacity && this.backgroundOpacity !== 0 ) ?
				DEFAULTS.backgroundOpacity : this.backgroundOpacity;

		}

		getBackgroundColor(): Color {

			return this.backgroundColor || DEFAULTS.backgroundColor;

		}

		getBackgroundTexture(): Texture {

			return this.backgroundTexture || DEFAULTS.getDefaultTexture();

		}

		getBackgroundUV(): readonly [number, number, number, number] {

			return this.backgroundUV ?? [ 0, 0, 1, 1 ];

		}

		getBackgroundShader(): BackgroundShaderStack | undefined {

			return this.backgroundShader;

		}

		/**
		 * @deprecated
		 */
		getAlignContent(): string {

			return this.alignContent || ( DEFAULTS as unknown as { alignContent?: string } ).alignContent || '';

		}

		getAlignItems(): string {

			return this.alignItems || DEFAULTS.alignItems;

		}

		getContentDirection(): string {

			return this.contentDirection || DEFAULTS.contentDirection;

		}

		getGap(): number {

			return this.gap || 0;

		}

		getFlexWrap(): string {

			return this.flexWrap || 'nowrap';

		}

		getJustifyContent(): string {

			return this.justifyContent || DEFAULTS.justifyContent;

		}

		getInterLine(): number {

			return ( this.interLine === undefined ) ? DEFAULTS.interLine : this.interLine;

		}

		getOffset(): number {

			return ( this.offset === undefined ) ? DEFAULTS.offset : this.offset;

		}

		getBackgroundSize(): string {

			return ( this.backgroundSize === undefined ) ? DEFAULTS.backgroundSize : this.backgroundSize;

		}

		getHiddenOverflow(): boolean {

			return ( this.hiddenOverflow === undefined ) ? DEFAULTS.hiddenOverflow : this.hiddenOverflow;

		}

		getBestFit(): string {

			return ( this.bestFit === undefined ) ? DEFAULTS.bestFit : this.bestFit;

		}

		///////////////
		///  UPDATE
		///////////////

		/**
		 * Filters children in order to compute only one times children lists
		 * @private
		 */
		_rebuildChildrenLists(): void {

			// Stores all children that are ui
			this.childrenUIs = uiChildren( this.children );

			// Stores all children that are box
			this.childrenBoxes = uiChildren( this.children, 'isBoxComponent' );

			// Stores all children that are inline
			this.childrenInlines = uiChildren( this.children, 'isInline' );

			// Stores all children that are text
			this.childrenTexts = uiChildren( this.children, 'isText' );
		}

		/**
		 * Try to retrieve parentUI after each structural change
		 * @private
		 */
		_rebuildParentUI = (event?: { type: string }): void => {

			const parent = this.parent;
			const updatable = asInstance( this );
			if ( isUIComponent( parent ) ) {

				this.parentUI = parent;
				// reached through its parent's traversal from now on
				UpdateManager.unregister( updatable );

			} else {

				this.parentUI = null;
				// a root again when put under a plain Object3D; a detached component is not
				// tracked (nothing keeps it alive), set() or a later add registers it again
				if ( event?.type === 'added' ) UpdateManager.register( updatable );
				else UpdateManager.unregister( updatable );

			}

		};

		/**
		 * When the user calls component.add, it registers for updates,
		 * then call THREE.Object3D.add.
		 */
		override add(...objects: Object3D[]): this {

			// The parent positions its UI children (and may be sized by them)
			if ( objects.some( isUIComponent ) ) {

				UpdateManager.requestLayoutChain( asInstance( this ) );

			}

			const result = super.add( ...objects );

			this._rebuildChildrenLists();

			return result as this;

		}

		/**
		 * When the user calls component.remove, it registers for updates,
		 * then call THREE.Object3D.remove.
		 */
		override remove(...objects: Object3D[]): this {

			// The remaining UI children get repositioned
			if ( objects.some( isUIComponent ) ) {

				UpdateManager.requestLayoutChain( asInstance( this ) );

			}

			const result = super.remove( ...objects );

			this._rebuildChildrenLists();

			return result as this;

		}

		//

		update(updateParsing?: boolean, updateLayout?: boolean, updateInner?: boolean): void {

			UpdateManager.requestUpdate( asInstance( this ), updateParsing, updateLayout, updateInner );

		}

		onAfterUpdate(): void {

		}

		/**
		 * Called by FontLibrary when the font requested for the current component is ready.
		 * Trigger an update for the component whose font is now available.
		 * @private - "package protected"
		 */
		_updateFontFamily(font: string | FontJSON): void {

			this.fontFamily = font;

			// every text below measures with it; the ancestors may be sized by those texts
			this.update( true, true, false );
			if ( this.parentUI ) UpdateManager.requestLayoutChain( asInstance( this.parentUI ) );

		}

		/** @private - "package protected" */
		_updateFontTexture(texture: Texture): void {

			if ( this.fontTexture === texture ) return;
			this.fontTexture = texture;

			// Glyph sizes don't depend on the atlas: only the texts below need it, as
			// their material's texture, and to build their mesh when they waited for it.
			this.update( false, true, true );

		}

		/**
		 * Set this component's passed parameters.
		 * If necessary, take special actions.
		 * Update this component unless otherwise specified.
		 */
		set(options: MeshUIOptions): void {

			// What changed, split by who reads it: properties the children inherit
			// (read through _getProperty) update the whole subtree, the others only this
			// component; its children follow its relayout (see UpdateManager).
			let parsingNeedsUpdate = false;
			let layoutNeedsUpdate = false, ownLayoutNeedsUpdate = false;
			let innerNeedsUpdate = false, ownInnerNeedsUpdate = false;

			// Register to the update manager, so that it knows when to update

			UpdateManager.register( asInstance( this ) );

			// Abort if no option passed

			if ( !options ) return;

			// Set this component parameters according to options, and trigger updates accordingly
			// The benefit of having two types of updates, is to put everthing that takes time
			// in one batch, and the rest in the other. This way, efficient animation is possible with
			// attribute from the light batch.

			const self = this as unknown as Record<string, unknown>;

			for ( const prop in options ) {

				const value = options[ prop ];
				if ( sameValue( self[ prop ], value ) ) continue;

				switch ( prop ) {

					// inherited, and measured: texts below must measure again
					case 'content':
					case 'fontSize':
					case 'fontKerning':
					case 'breakOn':
					case 'whiteSpace':
						parsingNeedsUpdate = true;
						layoutNeedsUpdate = true;
						self[ prop ] = value;
						break;

					case 'bestFit':
						if ( this.isBlock ) {
							parsingNeedsUpdate = true;
							ownLayoutNeedsUpdate = true;
						}
						self[ prop ] = value;
						break;

					case 'width':
					case 'height':
					case 'padding':
					case 'paddingTop':
					case 'paddingRight':
					case 'paddingBottom':
					case 'paddingLeft':
						if ( this.isInlineBlock || ( this.isBlock && this.getBestFit() != 'none' ) ) parsingNeedsUpdate = true;
						ownLayoutNeedsUpdate = true;
						self[ prop ] = value;
						break;

					case 'letterSpacing':
						if ( this.isBlock && this.getBestFit() != 'none' ) parsingNeedsUpdate = true;
						layoutNeedsUpdate = true;
						self[ prop ] = value;
						break;

					case 'interLine':
						if ( this.isBlock && this.getBestFit() != 'none' ) parsingNeedsUpdate = true;
						ownLayoutNeedsUpdate = true;
						self[ prop ] = value;
						break;

					case 'margin':
					case 'marginTop':
					case 'marginRight':
					case 'marginBottom':
					case 'marginLeft':
					case 'textBoxEdge':
					case 'gap':
					case 'contentDirection':
					case 'flexWrap':
					case 'justifyContent':
					case 'alignItems':
						ownLayoutNeedsUpdate = true;
						self[ prop ] = value;
						break;

					case 'textAlign':
					case 'textType':
						layoutNeedsUpdate = true;
						self[ prop ] = value;
						break;

					case 'fontColor':
					case 'fontOpacity':
					case 'fontWeight':
					case 'fontOutlineWidth':
					case 'fontOutlineExpand':
					case 'fontOutlineColor':
					case 'fontSupersampling':
					case 'backgroundSlice':
					case 'backgroundSliceScale':
					case 'backgroundSize':
					case 'borderRadius':
					case 'borderWidth':
					case 'borderColor':
					case 'borderOpacity':
						innerNeedsUpdate = true;
						self[ prop ] = value;
						break;

					case 'offset':
					case 'backgroundColor':
					case 'backgroundOpacity':
					case 'backgroundTexture':
					case 'backgroundUV':
						ownInnerNeedsUpdate = true;
						self[ prop ] = value;
						break;

					case 'backgroundShader':
						ownInnerNeedsUpdate = true;
						self[ prop ] = value;
						// MaterialManager's, when it is mixed in.
						( asInstance( this ) as { rebuildBackgroundMaterial?: () => void } ).rebuildBackgroundMaterial?.();
						break;

					case 'hiddenOverflow':
						self[ prop ] = value;
						break;

				}

			}

			// special cases, this.update() must be called only when some files finished loading

			if ( options.fontFamily && options.fontFamily !== this._fontFamilySource ) {

				this._fontFamilySource = options.fontFamily;
				FontLibrary.setFontFamily( asInstance( this ), options.fontFamily );

			}

			if ( options.fontTexture && options.fontTexture !== this._fontTextureSource ) {

				this._fontTextureSource = options.fontTexture;
				FontLibrary.setFontTexture( asInstance( this ), options.fontTexture );

			}

			const layoutChanged = layoutNeedsUpdate || ownLayoutNeedsUpdate;

			// a block with Best Fit sizes its texts from their content and params: it has to fit them again
			if ( ( parsingNeedsUpdate || layoutChanged ) && this.parentUI && this.parentUI.getBestFit() != 'none' ) this.parentUI.update( true, true, false );

			// Call component update

			const updatable = asInstance( this );
			UpdateManager.requestUpdate( updatable, parsingNeedsUpdate, layoutNeedsUpdate, innerNeedsUpdate );
			if ( ownLayoutNeedsUpdate || ownInnerNeedsUpdate ) UpdateManager.request( updatable, false, ownLayoutNeedsUpdate, ownInnerNeedsUpdate, true );

			// the ancestors are positioned around (and may be sized by) this one
			if ( layoutChanged && this.parentUI ) UpdateManager.requestLayoutChain( asInstance( this.parentUI ) );

		}

		/////////////////////
		// STATES MANAGEMENT
		/////////////////////

		/** Store a new state in this component, with linked attributes */
		setupState(options: { state: string; attributes?: MeshUIOptions; onSet?: () => void }): void {

			this.states[ options.state ] = {
				attributes: options.attributes,
				onSet: options.onSet
			};

		}

		/** Set the attributes of a stored state of this component */
		setState(state: string): void {

			const savedState = this.states[ state ];

			if ( !savedState ) {
				console.warn( `state "${ state }" does not exist within this component:`, this.name );
				return;
			}

			if ( state === this.currentState ) return;

			this.currentState = state;

			if ( savedState.onSet ) savedState.onSet();

			if ( savedState.attributes ) this.set( savedState.attributes );

		}

		/** Get completely rid of this component and its children, also unregister it for updates
		 *  and pending font loads. Note: unlike `Object3D.clear()`, it disposes the GPU resources
		 *  of the whole subtree but leaves it attached (detach it with `removeFromParent()`).
		 *  Returns `this`, as `Object3D.clear()` does. */
		override clear(): this {

			this.traverse( ( obj ) => {

				UpdateManager.disposeOf( asInstance( obj ) );
				if ( isUIComponent( obj ) ) FontLibrary.forget( obj );

				const disposable = obj as unknown as { material?: Material | Material[]; geometry?: BufferGeometry };
				if ( Array.isArray( disposable.material ) ) disposable.material.forEach( material => material.dispose() );
				else if ( disposable.material ) disposable.material.dispose();

				// the frames' plane geometry is one shared by every frame
				if ( disposable.geometry && !disposable.geometry.userData.sharedUIGeometry ) disposable.geometry.dispose();

			} );

			return this;

		}
	}

	return MeshUIComponentMixin as unknown as TBase & Constructor<MeshUIComponentInstance>;

}
