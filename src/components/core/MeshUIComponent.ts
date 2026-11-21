import { Plane, Vector3, type Object3D, type Color, type Texture } from 'three';

import FontLibrary from './FontLibrary.js';
import UpdateManager, { type UpdatableComponent } from './UpdateManager.js';

import DEFAULTS from '../../utils/Defaults.js';
import { warnAboutDeprecatedAlignItems } from '../../utils/block-layout/AlignItems';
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
	padding?: number;
	letterSpacing?: number;
	interLine?: number;
	margin?: number;
	contentDirection?: string;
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
	backgroundSize?: string;
	borderRadius?: number | number[];
	borderWidth?: number;
	borderColor?: Color;
	borderOpacity?: number;
	hiddenOverflow?: boolean;
	fontFamily?: string | FontJSON;
	fontTexture?: Texture;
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

					const parentBox = this.parentUI as unknown as { getHeight(): number; getWidth(): number; padding?: number };
					const yLimit = ( parentBox.getHeight() / 2 ) - ( parentBox.padding || 0 );
					const xLimit = ( parentBox.getWidth() / 2 ) - ( parentBox.padding || 0 );

					const newPlanes = [
						new Plane( new Vector3( 0, 1, 0 ), yLimit ),
						new Plane( new Vector3( 0, -1, 0 ), yLimit ),
						new Plane( new Vector3( 1, 0, 0 ), xLimit ),
						new Plane( new Vector3( -1, 0, 0 ), xLimit )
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

				return this as unknown as MeshUIComponentInstance;

			}

			return ( this.parent as unknown as MeshUIComponentInstance ).getHighestParent();


		}

		/**
		 * look for a property in this object, and if does not find it, find in parents or return default value
		 * @private
		 */
		_getProperty(propName: string): unknown {

			const self = this as unknown as Record<string, unknown>;

			if ( self[ propName ] === undefined && this.parentUI ) {

				return ( this.parent as unknown as MeshUIComponentInstance )._getProperty( propName );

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

			const self = this as unknown as { fontTexture?: Texture };

			if ( self[ 'fontTexture' ] === undefined && this.parentUI ) {

				return ( this.parent as unknown as MeshUIComponentInstance )._getProperty( 'fontTexture' ) as Texture;

			} else if ( self[ 'fontTexture' ] !== undefined ) {

				return self[ 'fontTexture' ]!;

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

		getFontPXRange(): number {

			return this._getProperty( 'fontPXRange' ) as number;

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

			const self = this as unknown as { backgroundOpacity?: number };
			return ( !self.backgroundOpacity && self.backgroundOpacity !== 0 ) ?
				DEFAULTS.backgroundOpacity : self.backgroundOpacity;

		}

		getBackgroundColor(): Color {

			return ( this as unknown as { backgroundColor?: Color } ).backgroundColor || DEFAULTS.backgroundColor;

		}

		getBackgroundTexture(): Texture {

			return ( this as unknown as { backgroundTexture?: Texture } ).backgroundTexture || DEFAULTS.getDefaultTexture();

		}

		getBackgroundUV(): readonly [number, number, number, number] {

			return ( this as unknown as { backgroundUV?: readonly [number, number, number, number] } ).backgroundUV ?? [ 0, 0, 1, 1 ];

		}

		getBackgroundShader(): BackgroundShaderStack | undefined {

			return ( this as unknown as { backgroundShader?: BackgroundShaderStack } ).backgroundShader;

		}

		/**
		 * @deprecated
		 */
		getAlignContent(): string {

			return ( this as unknown as { alignContent?: string } ).alignContent || ( DEFAULTS as unknown as { alignContent?: string } ).alignContent || '';

		}

		getAlignItems(): string {

			return ( this as unknown as { alignItems?: string } ).alignItems || DEFAULTS.alignItems;

		}

		getContentDirection(): string {

			return ( this as unknown as { contentDirection?: string } ).contentDirection || DEFAULTS.contentDirection;

		}

		getJustifyContent(): string {

			return ( this as unknown as { justifyContent?: string } ).justifyContent || DEFAULTS.justifyContent;

		}

		getInterLine(): number {

			const self = this as unknown as { interLine?: number };
			return ( self.interLine === undefined ) ? DEFAULTS.interLine : self.interLine;

		}

		getOffset(): number {

			const self = this as unknown as { offset?: number };
			return ( self.offset === undefined ) ? DEFAULTS.offset : self.offset;

		}

		getBackgroundSize(): string {

			const self = this as unknown as { backgroundSize?: string };
			return ( self.backgroundSize === undefined ) ? DEFAULTS.backgroundSize : self.backgroundSize;

		}

		getHiddenOverflow(): boolean {

			const self = this as unknown as { hiddenOverflow?: boolean };
			return ( self.hiddenOverflow === undefined ) ? DEFAULTS.hiddenOverflow : self.hiddenOverflow;

		}

		getBestFit(): string {

			const self = this as unknown as { bestFit?: string };
			return ( self.bestFit === undefined ) ? DEFAULTS.bestFit : self.bestFit;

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
			this.childrenUIs = this.children.filter( ( child ) => ( child as unknown as MeshUIComponentInstance ).isUI ) as unknown as MeshUIComponentInstance[];

			// Stores all children that are box
			this.childrenBoxes = this.children.filter( ( child ) => ( child as unknown as MeshUIComponentInstance ).isBoxComponent ) as unknown as MeshUIComponentInstance[];

			// Stores all children that are inline
			this.childrenInlines = this.children.filter( ( child ) => ( child as unknown as MeshUIComponentInstance ).isInline ) as unknown as MeshUIComponentInstance[];

			// Stores all children that are text
			this.childrenTexts = this.children.filter( ( child ) => ( child as unknown as MeshUIComponentInstance ).isText ) as unknown as MeshUIComponentInstance[];
		}

		/**
		 * Try to retrieve parentUI after each structural change
		 * @private
		 */
		_rebuildParentUI = (): void => {

			const parent = this.parent as unknown as MeshUIComponentInstance | null;
			if ( parent && parent.isUI ) {

				this.parentUI = parent;

			} else {

				this.parentUI = null;

			}

		};

		/**
		 * When the user calls component.add, it registers for updates,
		 * then call THREE.Object3D.add.
		 */
		override add(...objects: Object3D[]): this {

			for ( const object of objects ) {

				// An inline component relies on its parent for positioning
				if ( ( object as unknown as MeshUIComponentInstance ).isInline ) this.update( undefined, true );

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

			for ( const object of objects ) {

				// An inline component relies on its parent for positioning
				if ( ( object as unknown as MeshUIComponentInstance ).isInline ) this.update( undefined, true );

			}

			const result = super.remove( ...objects );

			this._rebuildChildrenLists();

			return result as this;

		}

		//

		update(updateParsing?: boolean, updateLayout?: boolean, updateInner?: boolean): void {

			UpdateManager.requestUpdate( this as unknown as UpdatableComponent, updateParsing, updateLayout, updateInner );

		}

		onAfterUpdate(): void {

		}

		/**
		 * Called by FontLibrary when the font requested for the current component is ready.
		 * Trigger an update for the component whose font is now available.
		 * @private - "package protected"
		 */
		_updateFontFamily(font: string | FontJSON): void {

			( this as unknown as { fontFamily: string | FontJSON } ).fontFamily = font;

			this.traverse( ( child ) => {

				if ( ( child as unknown as MeshUIComponentInstance ).isUI ) ( child as unknown as MeshUIComponentInstance ).update( true, true, false );

			} );

			this.getHighestParent().update( false, true, false );

		}

		/** @private - "package protected" */
		_updateFontTexture(texture: Texture): void {

			( this as unknown as { fontTexture: Texture } ).fontTexture = texture;

			this.getHighestParent().update( false, true, false );

		}

		/**
		 * Set this component's passed parameters.
		 * If necessary, take special actions.
		 * Update this component unless otherwise specified.
		 */
		set(options: MeshUIOptions): void {

			let parsingNeedsUpdate: boolean | undefined, layoutNeedsUpdate: boolean | undefined, innerNeedsUpdate: boolean | undefined;

			// Register to the update manager, so that it knows when to update

			UpdateManager.register( this as unknown as UpdatableComponent );

			// Abort if no option passed

			if ( !options || Object.keys( options ).length === 0 ) return;

			// DEPRECATION Warnings until -------------------------------------- 7.x.x ---------------------------------------

			// Align content has been removed
			if ( options[ 'alignContent' ] ) {

				options[ 'alignItems' ] = options[ 'alignContent' ];

				if ( !options[ 'textAlign' ] ) {

					options[ 'textAlign' ] = options[ 'alignContent' ];

				}

				console.warn( '`alignContent` property has been deprecated, please rely on `alignItems` and `textAlign` instead.' );

				delete options[ 'alignContent' ];

			}

			// Align items left top bottom right will be removed
			if ( options[ 'alignItems' ] ) {

				warnAboutDeprecatedAlignItems( options[ 'alignItems' ] as string );

			}


			// Set this component parameters according to options, and trigger updates accordingly
			// The benefit of having two types of updates, is to put everthing that takes time
			// in one batch, and the rest in the other. This way, efficient animation is possible with
			// attribute from the light batch.

			const self = this as unknown as Record<string, unknown>;

			for ( const prop of Object.keys( options ) ) {

				if ( self[ prop ] != options[ prop ] ) {

					switch ( prop ) {

						case 'content':
						case 'fontSize':
						case 'fontKerning':
						case 'breakOn':
						case 'whiteSpace':
							if ( this.isText ) parsingNeedsUpdate = true;
							layoutNeedsUpdate = true;
							self[ prop ] = options[ prop ];
							break;

						case 'bestFit':
							if ( this.isBlock ) {
								parsingNeedsUpdate = true;
								layoutNeedsUpdate = true;
							}
							self[ prop ] = options[ prop ];
							break;

						case 'width':
						case 'height':
						case 'padding':
							if ( this.isInlineBlock || ( this.isBlock && this.getBestFit() != 'none' ) ) parsingNeedsUpdate = true;
							layoutNeedsUpdate = true;
							self[ prop ] = options[ prop ];
							break;

						case 'letterSpacing':
						case 'interLine':
							if ( this.isBlock && this.getBestFit() != 'none' ) parsingNeedsUpdate = true;
							layoutNeedsUpdate = true;
							self[ prop ] = options[ prop ];
							break;

						case 'margin':
						case 'contentDirection':
						case 'justifyContent':
						case 'alignContent':
						case 'alignItems':
						case 'textAlign':
						case 'textType':
							layoutNeedsUpdate = true;
							self[ prop ] = options[ prop ];
							break;

						case 'fontColor':
						case 'fontOpacity':
						case 'fontWeight':
						case 'fontOutlineWidth':
						case 'fontOutlineExpand':
						case 'fontOutlineColor':
						case 'fontSupersampling':
						case 'offset':
						case 'backgroundColor':
						case 'backgroundOpacity':
						case 'backgroundTexture':
						case 'backgroundUV':
							innerNeedsUpdate = true;
							self[ prop ] = options[ prop ];
							break;
						case 'backgroundShader':
							innerNeedsUpdate = true;
							self[ prop ] = options[ prop ];
							( this as unknown as { rebuildBackgroundMaterial?: () => void } ).rebuildBackgroundMaterial?.();
							break;
						case 'backgroundSize':
						case 'borderRadius':
						case 'borderWidth':
						case 'borderColor':
						case 'borderOpacity':
							innerNeedsUpdate = true;
							self[ prop ] = options[ prop ];
							break;

						case 'hiddenOverflow':
							self[ prop ] = options[ prop ];
							break;

					}

				}

			}

			// special cases, this.update() must be called only when some files finished loading

			if ( options.fontFamily ) {

				FontLibrary.setFontFamily( this as unknown as Parameters<typeof FontLibrary.setFontFamily>[ 0 ], options.fontFamily );

			}

			if ( options.fontTexture ) {

				FontLibrary.setFontTexture( this as unknown as Parameters<typeof FontLibrary.setFontTexture>[ 0 ], options.fontTexture as unknown as string );

			}

			// if font kerning changes for a child of a block with Best Fit enabled, we need to trigger parsing for the parent as well.
			if ( this.parentUI && this.parentUI.getBestFit() != 'none' ) this.parentUI.update( true, true, false );

			// Call component update

			this.update( parsingNeedsUpdate, layoutNeedsUpdate, innerNeedsUpdate );


			if ( layoutNeedsUpdate ) this.getHighestParent().update( false, true, false );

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

		/** Get completely rid of this component and its children, also unregister it for updates.
		 *  `Object3D.clear()` returns `this`; the original untyped version returned nothing —
		 *  returning `this` here is behavior-compatible (nothing here read the old return value)
		 *  and satisfies the override contract. */
		override clear(): this {

			this.traverse( ( obj ) => {

				UpdateManager.disposeOf( obj as unknown as UpdatableComponent );

				const disposable = obj as unknown as { material?: { dispose(): void }; geometry?: { dispose(): void } };
				if ( disposable.material ) disposable.material.dispose();

				if ( disposable.geometry ) disposable.geometry.dispose();

			} );

			return this;

		}
	}

	return MeshUIComponentMixin as unknown as TBase & Constructor<MeshUIComponentInstance>;

}
