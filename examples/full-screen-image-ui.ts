import gsap from 'gsap';
import {
	Group,
	LinearFilter,
	TextureLoader,
	type Scene,
	type Texture,
} from 'three';

import { Block } from '../src/index.js';

export interface Viewport {
	w: number;
	h: number;
	s: number;
}

export interface ImageAsset {
	texture: Texture;
	aspect: number;
}

export interface FullScreenImageAssets {
	logo: ImageAsset;
	muteOn: ImageAsset;
	muteOff: ImageAsset;
	plaque: ImageAsset;
	button: ImageAsset;
}

export interface FullScreenImageUrls {
	logo: string;
	muteOn: string;
	muteOff: string;
	plaque: string;
	button: string;
}

export interface Rect {
	x: number;
	y: number;
	w: number;
	h: number;
}

export interface FullScreenImageUILayout {
	logo: Rect;
	mute: Rect;
	plaque: Rect;
	/** Button coordinates are local to the plaque. */
	button: Rect;
	panelShownY: number;
	panelHiddenY: number;
}

type TweenVars = Record<string, unknown>;

/** The GSAP surface used by this example. Kept injectable so animations are testable. */
export interface TweenEngine {
	killTweensOf(target: object): void;
	fromTo(target: object, from: TweenVars, to: TweenVars): unknown;
	to(target: object, to: TweenVars): unknown;
}

const PANEL_BOTTOM_FRACTION = 0.20;
const OFFSCREEN_GAP = 40;

function fitByHeight(aspect: number, height: number, maxWidth: number): { w: number; h: number } {

	const naturalWidth = height * aspect;
	if ( naturalWidth <= maxWidth ) return { w: naturalWidth, h: height };
	return { w: maxWidth, h: maxWidth / aspect };

}

/**
 * Pure responsive layout used by the Three.js example and its tests.
 * Coordinates use the common centred orthographic-camera space.
 */
export function computeFullScreenImageUILayout(
	viewport: Viewport,
	aspects: Pick<Record<keyof FullScreenImageAssets, number>, 'logo' | 'muteOn' | 'plaque' | 'button'>,
): FullScreenImageUILayout {

	const { w, h, s } = viewport;
	if ( w <= 0 || h <= 0 || s <= 0 ) throw new RangeError( 'Viewport values must be positive' );
	if ( [ aspects.logo, aspects.muteOn, aspects.plaque, aspects.button ].some( aspect => aspect <= 0 ) ) {

		throw new RangeError( 'Image aspect ratios must be positive' );

	}

	const landscape = w > h;
	const edge = ( landscape ? 16 : 20 ) * s;
	const logoSize = fitByHeight( aspects.logo, ( landscape ? 48 : 64 ) * s, w * 0.34 );
	const muteSize = Math.min( 56 * s, h * 0.14 );

	// Its centre is only 20% above the bottom, so cap its height to keep the
	// fully-shown plaque inside the viewport even on very short landscape screens.
	const plaqueW = Math.min( w * ( landscape ? 0.44 : 0.86 ), h * 0.36 * aspects.plaque );
	const plaqueH = plaqueW / aspects.plaque;
	const naturalButtonH = plaqueH * 0.22;
	const buttonSize = fitByHeight( aspects.button, naturalButtonH, plaqueW * 0.78 );
	const buttonBottomMargin = plaqueH * 0.09;

	const panelShownY = -h / 2 + h * PANEL_BOTTOM_FRACTION;
	const panelHiddenY = -h / 2 - plaqueH / 2 - OFFSCREEN_GAP * s;

	return {
		logo: {
			x: -w / 2 + edge + logoSize.w / 2,
			y: h / 2 - edge - logoSize.h / 2,
			...logoSize,
		},
		mute: {
			x: w / 2 - edge - muteSize / 2,
			y: -h / 2 + edge + muteSize / 2,
			w: muteSize,
			h: muteSize,
		},
		plaque: { x: 0, y: 0, w: plaqueW, h: plaqueH },
		button: {
			x: 0,
			y: -plaqueH / 2 + buttonBottomMargin + buttonSize.h / 2,
			...buttonSize,
		},
		panelShownY,
		panelHiddenY,
	};

}

function loadImage(loader: TextureLoader, url: string): Promise<ImageAsset> {

	return new Promise( ( resolve, reject ) => {

		loader.load( url, texture => {

			texture.minFilter = LinearFilter;
			const image = texture.image as { width?: number; height?: number };
			const width = image.width ?? 0;
			const height = image.height ?? 0;
			if ( width <= 0 || height <= 0 ) {

				reject( new Error( `Image has invalid dimensions: ${ url }` ) );
				return;

			}
			resolve( { texture, aspect: width / height } );

		}, undefined, reject );

	} );

}

/** Load the five WebP images before constructing the interface. */
export async function loadFullScreenImageAssets(loader: TextureLoader, urls: FullScreenImageUrls): Promise<FullScreenImageAssets> {

	const [ logo, muteOn, muteOff, plaque, button ] = await Promise.all( [
		loadImage( loader, urls.logo ),
		loadImage( loader, urls.muteOn ),
		loadImage( loader, urls.muteOff ),
		loadImage( loader, urls.plaque ),
		loadImage( loader, urls.button ),
	] );
	return { logo, muteOn, muteOff, plaque, button };

}

function texturedBlock(asset: ImageAsset): Block {

	return new Block( {
		width: 1,
		height: 1,
		backgroundTexture: asset.texture,
		backgroundOpacity: 1,
		backgroundSize: 'stretch',
	} );

}

function contains(rect: Rect, x: number, y: number): boolean {

	return Math.abs( x - rect.x ) <= rect.w / 2 && Math.abs( y - rect.y ) <= rect.h / 2;

}

/**
 * Complete image-only HUD example:
 * logo at top-left, mute at bottom-right, and a flex-based plaque/button panel.
 */
export class FullScreenImageUI {

	readonly root = new Group();
	readonly panel = new Group();
	readonly logo: Block;
	readonly mute: Block;
	readonly plaque: Block;
	readonly button: Block;

	private layoutState: FullScreenImageUILayout;
	private viewport: Viewport;
	private muted = true;
	private panelVisible = false;

	constructor(
		scene: Scene,
		private readonly assets: FullScreenImageAssets,
		viewport: Viewport,
		private readonly tween: TweenEngine = gsap,
	) {

		this.viewport = viewport;
		this.logo = texturedBlock( assets.logo );
		this.mute = texturedBlock( assets.muteOff );
		this.plaque = texturedBlock( assets.plaque );
		this.button = texturedBlock( assets.button );

		this.logo.autoLayout = false;
		this.mute.autoLayout = false;
		this.plaque.autoLayout = false;
		this.plaque.set( { contentDirection: 'column-reverse', alignItems: 'center' } );
		this.plaque.add( this.button );
		this.panel.add( this.plaque );
		this.root.add( this.logo, this.mute, this.panel );
		scene.add( this.root );

		this.layoutState = this.computeLayout();
		this.panel.visible = false;
		this.layout( viewport );

	}

	private computeLayout(): FullScreenImageUILayout {

		return computeFullScreenImageUILayout( this.viewport, {
			logo: this.assets.logo.aspect,
			muteOn: this.assets.muteOn.aspect,
			plaque: this.assets.plaque.aspect,
			button: this.assets.button.aspect,
		} );

	}

	layout(viewport: Viewport): void {

		this.viewport = viewport;
		this.layoutState = this.computeLayout();
		const l = this.layoutState;

		this.logo.set( { width: l.logo.w, height: l.logo.h } );
		this.logo.position.set( l.logo.x, l.logo.y, 0 );
		this.mute.set( { width: l.mute.w, height: l.mute.h } );
		this.mute.position.set( l.mute.x, l.mute.y, 0 );

		this.plaque.set( { width: l.plaque.w, height: l.plaque.h } );
		this.plaque.position.set( 0, 0, 0 );
		this.button.set( {
			width: l.button.w,
			height: l.button.h,
			margin: l.plaque.h * 0.09,
		} );
		this.panel.position.set( 0, this.panelVisible ? l.panelShownY : l.panelHiddenY, 0 );

	}

	showPanel(): void {

		this.panelVisible = true;
		this.panel.visible = true;
		this.tween.killTweensOf( this.panel.position );
		this.tween.fromTo(
			this.panel.position,
			{ y: this.layoutState.panelHiddenY },
			{ y: this.layoutState.panelShownY, duration: 0.5, ease: 'back.out(1.5)' },
		);

	}

	hidePanel(): void {

		this.panelVisible = false;
		this.tween.killTweensOf( this.panel.position );
		this.tween.to( this.panel.position, {
			y: this.layoutState.panelHiddenY,
			duration: 0.35,
			ease: 'power2.in',
			onComplete: () => { this.panel.visible = false; },
		} );

	}

	setMuted(muted: boolean): void {

		this.muted = muted;
		this.mute.set( { backgroundTexture: muted ? this.assets.muteOff.texture : this.assets.muteOn.texture } );

	}

	toggleMuted(): boolean {

		this.setMuted( !this.muted );
		return this.muted;

	}

	hitMute(x: number, y: number): boolean {

		return contains( this.layoutState.mute, x, y );

	}

	hitButton(x: number, y: number): boolean {

		if ( !this.panelVisible ) return false;
		const button = this.layoutState.button;
		return contains( { ...button, y: button.y + this.panel.position.y }, x, y );

	}

	get currentLayout(): Readonly<FullScreenImageUILayout> {

		return this.layoutState;

	}

}
