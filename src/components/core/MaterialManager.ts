/* eslint-disable camelcase */
//@TODO: Get rid of non camelcase uniforms

import { ShaderMaterial, Vector2, Vector4, type Color, type Texture, type Plane, type Material } from 'three';
import Defaults from '../../utils/Defaults.js';
import type { Constructor } from '../../utils/mix';
import type { MeshUIComponentInstance } from './MeshUIComponent';
import shineGLSL from '../../shaders/shine.frag.glsl?raw';
import blinkGLSL from '../../shaders/blink.frag.glsl?raw';
import progressGLSL from '../../shaders/progress.frag.glsl?raw';
import type { BackgroundCustomShader, BackgroundShader } from './MeshUIComponent';

interface Uniform<T> { value: T; }

interface BackgroundEffectUniforms {
	active: Uniform<number>;
	time: Uniform<number>;
	progress: Uniform<number>;
	value: Uniform<number>;
	direction: Uniform<number>;
	color: Uniform<Color>;
	opacity: Uniform<number>;
}

function shaderStack(shader: ReturnType<MeshUIComponentInstance['getBackgroundShader']>): readonly BackgroundShader[] {

	if ( !shader ) return [];
	return Array.isArray( shader ) ? shader : [ shader as BackgroundShader ];

}

function customUniformType(value: unknown): string {

	if ( typeof value === 'number' ) return 'float';
	if ( typeof value === 'boolean' ) return 'bool';
	const typed = value as Record<string, unknown> | null;
	if ( typed?.isColor ) return 'vec3';
	if ( typed?.isVector2 ) return 'vec2';
	if ( typed?.isVector3 ) return 'vec3';
	if ( typed?.isVector4 ) return 'vec4';
	if ( typed?.isMatrix3 ) return 'mat3';
	if ( typed?.isMatrix4 ) return 'mat4';
	if ( typed?.isTexture ) return 'sampler2D';
	throw new TypeError( 'Unsupported custom UI shader uniform value. Use a number, boolean, THREE.Color, vector, matrix, or texture.' );

}

export interface TextUniforms {
	u_texture: Uniform<Texture>;
	u_color: Uniform<Color>;
	u_opacity: Uniform<number>;
	u_weight: Uniform<number>;
	u_outlineWidth: Uniform<number>;
	u_outlineExpand: Uniform<number>;
	u_outlineColor: Uniform<Color>;
	u_pxRange: Uniform<number>;
	u_useRGSS: Uniform<boolean>;
}

export interface BackgroundUniforms {
	u_texture: Uniform<Texture>;
	u_color: Uniform<Color>;
	u_opacity: Uniform<number>;
	u_backgroundMapping: Uniform<number | undefined>;
	u_borderWidth: Uniform<number>;
	u_borderColor: Uniform<Color>;
	u_borderRadiusTopLeft: Uniform<number>;
	u_borderRadiusTopRight: Uniform<number>;
	u_borderRadiusBottomRight: Uniform<number>;
	u_borderRadiusBottomLeft: Uniform<number>;
	u_borderOpacity: Uniform<number>;
	u_size: Uniform<Vector2>;
	/** 1 when the shader stack has a shine effect (read by app code; not by the shader). */
	u_shaderType: Uniform<number>;
	u_tSize: Uniform<Vector2>;
	u_uvRect: Uniform<Vector4>;
	/** 9-slice insets in texture pixels: top, right, bottom, left. */
	u_slice: Uniform<Vector4>;
	u_sliceScale: Uniform<number>;
	u_shaderTime: Uniform<number>;
	u_shineColor: Uniform<Color>;
	u_shineOpacity: Uniform<number>;
	u_shineWidth: Uniform<number>;
	u_shineAngle: Uniform<number>;
	u_shineSpeed: Uniform<number>;
	u_blinkColor: Uniform<Color>;
	u_blinkOpacity: Uniform<number>;
	u_blinkSpeed: Uniform<number>;
}

/** A texture whose image is already loaded, as read by `updateBackgroundMaterial`. */
interface LoadedTexture extends Texture {
	image: { width: number; height: number };
	isDefault?: boolean;
}

export interface MaterialManagerInstance {
	textUniforms: TextUniforms;
	backgroundUniforms: BackgroundUniforms;
	backgroundEffectUniforms: BackgroundEffectUniforms[];
	backgroundMaterial?: ShaderMaterial;
	fontMaterial?: ShaderMaterial;
	clippingPlanes?: Plane[];
	size?: Vector2;
	updateBackgroundMaterial(): void;
	updateBackgroundShaderTime(timeSeconds: number): void;
	updateTextMaterial(): void;
	getBackgroundMaterial(): ShaderMaterial;
	getFontMaterial(): ShaderMaterial;
	_makeTextMaterial(): ShaderMaterial;
	_makeBackgroundMaterial(): ShaderMaterial;
	rebuildBackgroundMaterial(): void;
	updateClippingPlanes(value?: Plane[]): void;
	_cullFrame(): void;
}

/** Same planes, compared by value (normal and constant). */
function samePlanes(a: readonly Plane[], b: readonly Plane[] | undefined): boolean {

	if ( !b || a.length !== b.length ) return false;
	for ( let i = 0; i < a.length; i++ ) {

		const p = a[ i ]!, q = b[ i ]!;
		if ( p.constant !== q.constant || !p.normal.equals( q.normal ) ) return false;

	}
	return true;

}

/** Whether a UI ancestor hides its overflow: without one, a component has no clipping planes. */
function hasClippingAncestor(component: MeshUIComponentInstance): boolean {

	for ( let node = component.parentUI; node; node = node.parentUI ) {

		if ( node.getHiddenOverflow() ) return true;

	}
	return false;

}

/**

Job:
- Host the materials of a given component.
- Update a component's materials clipping planes.
- Update a material uniforms and such.

Knows:
- Its component materials.
- Its component ancestors clipping planes.

 */
export default function MaterialManager<TBase extends Constructor<MeshUIComponentInstance>>(Base: TBase): TBase & Constructor<MaterialManagerInstance> {

	class MaterialManagerMixin extends Base {

		declare textUniforms: TextUniforms;
		declare backgroundUniforms: BackgroundUniforms;
		declare backgroundEffectUniforms: BackgroundEffectUniforms[];
		declare backgroundMaterial?: ShaderMaterial;
		declare fontMaterial?: ShaderMaterial;
		declare clippingPlanes?: Plane[];
		declare size?: Vector2;
		/** The frame was hidden by _cullFrame (not by the app). */
		declare _frameCulled?: boolean;

		constructor(...args: any[]) {

			super( ...args );

			this.textUniforms = {
				u_texture: { value: this.getFontTexture() },
				u_color: { value: this.getFontColor() },
				u_opacity: { value: this.getFontOpacity() },
				u_weight: { value: this.getFontWeight() },
				u_outlineWidth: { value: this.getFontOutlineWidth() },
				u_outlineExpand: { value: this.getFontOutlineExpand() },
				u_outlineColor: { value: this.getFontOutlineColor() },
				u_pxRange: { value: this.getFontPXRange() },
				u_useRGSS: { value: this.getFontSupersampling() },
			};

			this.backgroundUniforms = {
				u_texture: { value: this.getBackgroundTexture() },
				u_color: { value: this.getBackgroundColor() },
				u_opacity: { value: this.getBackgroundOpacity() },
				u_backgroundMapping: { value: undefined },
				u_borderWidth: { value: this.getBorderWidth() },
				u_borderColor: { value: this.getBorderColor() },
				u_borderRadiusTopLeft: { value: this.getBorderRadius() as number },
				u_borderRadiusTopRight: { value: this.getBorderRadius() as number },
				u_borderRadiusBottomRight: { value: this.getBorderRadius() as number },
				u_borderRadiusBottomLeft: { value: this.getBorderRadius() as number },
				u_borderOpacity: { value: this.getBorderOpacity() },
				u_size: { value: new Vector2( 1, 1 ) },
				u_tSize: { value: new Vector2( 1, 1 ) },
				u_uvRect: { value: new Vector4( 0, 0, 1, 1 ) },
				u_slice: { value: new Vector4( 0, 0, 0, 0 ) },
				u_sliceScale: { value: 1 },
				u_shaderType: { value: 0 },
				u_shaderTime: { value: 0 },
				u_shineColor: { value: Defaults.backgroundWhiteColor.clone() },
				u_shineOpacity: { value: 0.65 },
				u_shineWidth: { value: 0.16 },
				u_shineAngle: { value: 20 },
				u_shineSpeed: { value: 0.7 },
				u_blinkColor: { value: Defaults.backgroundWhiteColor.clone() },
				u_blinkOpacity: { value: 0.25 },
				u_blinkSpeed: { value: 1 }
			};
			this.backgroundEffectUniforms = [];

		}

		/**
		 * Update backgroundMaterial uniforms.
		 * Used within MaterialManager and in Block and InlineBlock innerUpdates.
		 */
		updateBackgroundMaterial(): void {

			const texture = this.getBackgroundTexture() as LoadedTexture;
			this.backgroundUniforms.u_texture.value = texture;

			const uv = this.getBackgroundUV();
			this.backgroundUniforms.u_uvRect.value.set( uv[ 0 ], uv[ 1 ], uv[ 2 ], uv[ 3 ] );
			// a texture still loading has no image yet: its size comes with the set() after the load
			const image = texture.image as { width?: number; height?: number } | null | undefined;
			this.backgroundUniforms.u_tSize.value.set( ( image?.width ?? 1 ) * uv[ 2 ], ( image?.height ?? 1 ) * uv[ 3 ] );

			if ( this.size ) this.backgroundUniforms.u_size.value.copy( this.size );

			const sliced = this as unknown as { backgroundSlice?: number | number[]; backgroundSliceScale?: number };
			const slice = typeof sliced.backgroundSlice === 'number' ? [ sliced.backgroundSlice, sliced.backgroundSlice, sliced.backgroundSlice, sliced.backgroundSlice ] : sliced.backgroundSlice ?? [ 0, 0, 0, 0 ];
			this.backgroundUniforms.u_slice.value.set( slice[ 0 ] ?? 0, slice[ 1 ] ?? 0, slice[ 2 ] ?? 0, slice[ 3 ] ?? 0 );
			this.backgroundUniforms.u_sliceScale.value = sliced.backgroundSliceScale ?? 1;

			if ( texture.isDefault ) {

				this.backgroundUniforms.u_color.value = this.getBackgroundColor();

				this.backgroundUniforms.u_opacity.value = this.getBackgroundOpacity();

			} else {

				this.backgroundUniforms.u_color.value = ( this as unknown as { backgroundColor?: Color } ).backgroundColor || Defaults.backgroundWhiteColor;

				const bgOpacity = ( this as unknown as { backgroundOpacity?: number } ).backgroundOpacity;
				this.backgroundUniforms.u_opacity.value = ( !bgOpacity && bgOpacity !== 0 ) ?
					Defaults.backgroundOpaqueOpacity :
					bgOpacity;

			}

			this.backgroundUniforms.u_backgroundMapping.value = ( () => {

				switch ( this.getBackgroundSize() ) {

					case 'stretch':
						return 0;
					case 'contain':
						return 1;
					case 'cover':
						return 2;
					case 'slice':
						return 3;

				}
				return undefined;

			} )();

			const shaders = shaderStack( this.getBackgroundShader() );
			const shine = shaders.find( shader => shader.type === 'shine' );
			const blink = shaders.find( shader => shader.type === 'blink' );
			this.backgroundUniforms.u_shaderType.value = shine ? 1 : 0;
			if ( shine?.type === 'shine' ) {

				this.backgroundUniforms.u_shineColor.value.copy( shine.color );
				this.backgroundUniforms.u_shineOpacity.value = shine.opacity;
				this.backgroundUniforms.u_shineWidth.value = shine.width;
				this.backgroundUniforms.u_shineAngle.value = shine.angle;
				this.backgroundUniforms.u_shineSpeed.value = shine.speed;

			}
			if ( blink?.type === 'blink' ) {

				this.backgroundUniforms.u_blinkColor.value.copy( blink.color );
				this.backgroundUniforms.u_blinkOpacity.value = blink.opacity;
				this.backgroundUniforms.u_blinkSpeed.value = blink.speed;

			}

			const borderRadius = this.getBorderRadius();
			this.backgroundUniforms.u_borderWidth.value = this.getBorderWidth();
			this.backgroundUniforms.u_borderColor.value = this.getBorderColor();
			this.backgroundUniforms.u_borderOpacity.value = this.getBorderOpacity();

			//

			if ( Array.isArray( borderRadius ) ) {

				this.backgroundUniforms.u_borderRadiusTopLeft.value = borderRadius[ 0 ]!;
				this.backgroundUniforms.u_borderRadiusTopRight.value = borderRadius[ 1 ]!;
				this.backgroundUniforms.u_borderRadiusBottomRight.value = borderRadius[ 2 ]!;
				this.backgroundUniforms.u_borderRadiusBottomLeft.value = borderRadius[ 3 ]!;

			} else {

				this.backgroundUniforms.u_borderRadiusTopLeft.value = borderRadius;
				this.backgroundUniforms.u_borderRadiusTopRight.value = borderRadius;
				this.backgroundUniforms.u_borderRadiusBottomRight.value = borderRadius;
				this.backgroundUniforms.u_borderRadiusBottomLeft.value = borderRadius;

			}

			this._cullFrame();

		}

		/**
		 * The background shader's alpha is u_opacity × everything else (texture, effects,
		 * custom shaders only change the color under it) plus the border's: with both at
		 * zero the frame draws nothing, so skip its draw call. Only ever un-hides a frame
		 * it hid itself — a frame hidden by the app stays hidden.
		 */
		_cullFrame(): void {

			const frame = ( this as unknown as { frame?: { visible: boolean } } ).frame;
			if ( !frame ) return;
			const uniforms = this.backgroundUniforms;
			const invisible = uniforms.u_opacity.value === 0 &&
				!( uniforms.u_borderWidth.value > 0 && uniforms.u_borderOpacity.value > 0 );
			if ( invisible ) {

				if ( frame.visible ) {

					frame.visible = false;
					this._frameCulled = true;

				}

			} else if ( this._frameCulled ) {

				frame.visible = true;
				this._frameCulled = false;

			}

		}

		updateBackgroundShaderTime(timeSeconds: number): void {

			this.backgroundUniforms.u_shaderTime.value = timeSeconds;
			const shaders = shaderStack( this.getBackgroundShader() );
			for ( let index = 0; index < shaders.length; index++ ) {

				const shader = shaders[ index ]!;
				const playback = shader.playback;
				const effectUniforms = this.backgroundEffectUniforms[ index ];
				if ( playback.active && !playback.paused ) {

					if ( playback.startedAt === undefined ) playback.startedAt = timeSeconds - playback.elapsed;
					playback.elapsed = Math.max( 0, timeSeconds - playback.startedAt );
					if ( playback.duration !== undefined && playback.elapsed >= playback.duration ) {

						if ( playback.loop ) {

							playback.elapsed %= playback.duration;
							playback.startedAt = timeSeconds - playback.elapsed;

						} else {

							playback.elapsed = playback.duration;
							playback.active = false;

						}

					}

				}
				if ( effectUniforms ) {

					effectUniforms.active.value = playback.active ? 1 : 0;
					effectUniforms.time.value = playback.elapsed;
					effectUniforms.progress.value = playback.duration ? Math.min( 1, playback.elapsed / playback.duration ) : 0;

				}
				if ( shader.type === 'custom' ) shader.update?.( timeSeconds, shader.uniforms );

			}

		}

		/**
		 * Update backgroundMaterial uniforms.
		 * Used within MaterialManager and in Text innerUpdates.
		 */
		updateTextMaterial(): void {

			this.textUniforms.u_texture.value = this.getFontTexture();
			this.textUniforms.u_color.value = this.getFontColor();
			this.textUniforms.u_opacity.value = this.getFontOpacity();
			this.textUniforms.u_weight.value = this.getFontWeight();
			this.textUniforms.u_outlineWidth.value = this.getFontOutlineWidth();
			this.textUniforms.u_outlineExpand.value = this.getFontOutlineExpand();
			this.textUniforms.u_outlineColor.value = this.getFontOutlineColor();
			this.textUniforms.u_pxRange.value = this.getFontPXRange();
			this.textUniforms.u_useRGSS.value = this.getFontSupersampling();

		}

		/** Called by Block, which needs the background material to create a mesh */
		getBackgroundMaterial(): ShaderMaterial {

			if ( !this.backgroundMaterial || !this.backgroundUniforms ) {

				this.backgroundMaterial = this._makeBackgroundMaterial();

			}

			return this.backgroundMaterial;

		}

		/** Called by Text to get the font material */
		getFontMaterial(): ShaderMaterial {

			if ( !this.fontMaterial || !this.textUniforms ) {

				this.fontMaterial = this._makeTextMaterial();

			}

			return this.fontMaterial;

		}

		/** @private */
		_makeTextMaterial(): ShaderMaterial {

			return new ShaderMaterial( {
				uniforms: this.textUniforms as unknown as Record<string, { value: unknown }>,
				transparent: true,
				clipping: true,
				vertexShader: textVertex,
				fragmentShader: textFragment,
				// `extensions.derivatives` (OES_standard_derivatives) dropped: this
				// three.js version is WebGL2-only, where dFdx/dFdy/fwidth (used by
				// this shader) are core GLSL ES 3.0 builtins — confirmed nothing in
				// three.js's own Material/WebGLProgram source reads that flag anymore.
			} );

		}

		/** @private */
		_makeBackgroundMaterial(): ShaderMaterial {

			const shaders = shaderStack( this.getBackgroundShader() );
			this.backgroundEffectUniforms = shaders.map( shader => ( {
				active: { value: shader.playback.active ? 1 : 0 },
				time: { value: shader.playback.elapsed },
				progress: { value: 0 },
				value: { value: shader.type === 'progress' ? shader.value : 0 },
				direction: { value: shader.type === 'progress' && shader.direction === 'vertical' ? 1 : 0 },
				color: { value: shader.type === 'progress' ? shader.color : Defaults.backgroundWhiteColor.clone() },
				opacity: { value: shader.type === 'progress' ? shader.opacity : 1 },
			} ) );
			const effectMaterialUniforms: Record<string, { value: unknown }> = {};
			const effectDeclarations: string[] = [];
			for ( let index = 0; index < this.backgroundEffectUniforms.length; index++ ) {

				const uniforms = this.backgroundEffectUniforms[ index ]!;
				effectMaterialUniforms[ `u_effectActive${ index }` ] = uniforms.active;
				effectMaterialUniforms[ `u_effectTime${ index }` ] = uniforms.time;
				effectMaterialUniforms[ `u_effectProgress${ index }` ] = uniforms.progress;
				effectMaterialUniforms[ `u_effectValue${ index }` ] = uniforms.value;
				effectMaterialUniforms[ `u_effectDirection${ index }` ] = uniforms.direction;
				effectMaterialUniforms[ `u_effectColor${ index }` ] = uniforms.color;
				effectMaterialUniforms[ `u_effectOpacity${ index }` ] = uniforms.opacity;
				effectDeclarations.push( `uniform float u_effectActive${ index };\nuniform float u_effectTime${ index };\nuniform float u_effectProgress${ index };\nuniform float u_effectValue${ index };\nuniform float u_effectDirection${ index };\nuniform vec3 u_effectColor${ index };\nuniform float u_effectOpacity${ index };` );

			}
			const customShaders = shaders.filter( ( shader ): shader is BackgroundCustomShader => shader.type === 'custom' );
			const customUniforms: Record<string, { value: unknown }> = {};
			for ( const shader of customShaders ) {

				for ( const [ name, uniform ] of Object.entries( shader.uniforms ) ) {

					if ( name in customUniforms ) throw new Error( `Duplicate custom UI shader uniform "${ name }"` );
					customUniforms[ name ] = uniform;

				}

			}
			for ( const name of Object.keys( customUniforms ) ) {

				if ( name in this.backgroundUniforms || name === 'u_time' ) throw new Error( `Custom UI shader uniform "${ name }" is reserved` );
				if ( !/^[A-Za-z_][A-Za-z0-9_]*$/.test( name ) ) throw new Error( `Invalid custom UI shader uniform name: "${ name }"` );

			}
			const customDeclarations = Object.entries( customUniforms )
				.map( ( [ name, uniform ] ) => `uniform ${ customUniformType( uniform.value ) } ${ name };` )
				.join( '\n' );
			let customIndex = 0;
			const customSources: string[] = [];
			const effectCalls = shaders.map( ( shader, index ) => {

				if ( shader.type === 'shine' ) return `if ( u_effectActive${ index } > 0.5 ) shadedColor = applyShineShader( shadedColor, vUv, u_effectTime${ index } );`;
				if ( shader.type === 'blink' ) return `if ( u_effectActive${ index } > 0.5 ) shadedColor = applyBlinkShader( shadedColor, vUv, u_effectTime${ index } );`;
				if ( shader.type === 'progress' ) return `if ( u_effectActive${ index } > 0.5 ) shadedColor = applyProgressShader( shadedColor, vUv, u_effectValue${ index }, u_effectDirection${ index }, u_effectColor${ index }, u_effectOpacity${ index } );`;
				const functionName = `applyCustomShader${ customIndex++ }`;
				customSources.push( shader.fragment
					.replace( /\bapplyCustomShader\b/g, functionName )
					.replace( /\bu_localTime\b/g, `u_effectTime${ index }` )
					.replace( /\bu_progress\b/g, `u_effectProgress${ index }` ) );
				return `if ( u_effectActive${ index } > 0.5 ) shadedColor = ${ functionName }( shadedColor, vUv );`;

			} ).join( '\n\t' );

			return new ShaderMaterial( {
				uniforms: { ...this.backgroundUniforms, ...customUniforms, ...effectMaterialUniforms, u_time: this.backgroundUniforms.u_shaderTime } as unknown as Record<string, { value: unknown }>,
				transparent: true,
				clipping: true,
				vertexShader: backgroundVertex,
				fragmentShader: makeBackgroundFragment( customSources, `${ customDeclarations }\n${ effectDeclarations.join( '\n' ) }`, effectCalls ),
				// see the same note in _makeTextMaterial() above
			} );

		}

		rebuildBackgroundMaterial(): void {

			const previous = this.backgroundMaterial;
			const next = this._makeBackgroundMaterial();
			next.clippingPlanes = this.clippingPlanes ?? null;
			this.backgroundMaterial = next;
			const frame = ( this as unknown as { frame?: { material: Material } } ).frame;
			if ( frame ) frame.material = next;
			previous?.dispose();

		}

		/**
		 * Update a component's materials clipping planes.
		 * Called every frame.
		 */
		updateClippingPlanes(value?: Plane[]): void {

			// The common case — nothing above hides its overflow — allocates nothing
			if ( value === undefined && !hasClippingAncestor( this as unknown as MeshUIComponentInstance ) ) {

				if ( this.clippingPlanes && this.clippingPlanes.length === 0 ) return;
				value = [];

			}

			const newClippingPlanes = value !== undefined ? value : this.getClippingPlanes();

			if ( !samePlanes( newClippingPlanes, this.clippingPlanes ) ) {

				this.clippingPlanes = newClippingPlanes;

				if ( this.fontMaterial ) this.fontMaterial.clippingPlanes = this.clippingPlanes;

				if ( this.backgroundMaterial ) this.backgroundMaterial.clippingPlanes = this.clippingPlanes;

			}

		}

	}

	return MaterialManagerMixin as unknown as TBase & Constructor<MaterialManagerInstance>;

}

////////////////
// Text shaders
////////////////

const textVertex = `
varying vec2 vUv;

#include <clipping_planes_pars_vertex>

void main() {

	vUv = uv;
	vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
	gl_Position = projectionMatrix * mvPosition;
	gl_Position.z -= 0.00001;

	#include <clipping_planes_vertex>

}
`;

//

const textFragment = `

uniform sampler2D u_texture;
uniform vec3 u_color;
uniform float u_opacity;
uniform float u_weight;
uniform float u_outlineWidth;
uniform float u_outlineExpand;
uniform vec3 u_outlineColor;
uniform float u_pxRange;
uniform bool u_useRGSS;

varying vec2 vUv;

#include <clipping_planes_pars_fragment>

// functions from the original msdf repo:
// https://github.com/Chlumsky/msdfgen#using-a-multi-channel-distance-field

float median(float r, float g, float b) {
	return max(min(r, g), min(max(r, g), b));
}

float rawDistanceAt(vec2 sampleUV) {
	vec3 msd = texture( u_texture, sampleUV ).rgb;
	return median( msd.r, msd.g, msd.b );
}

float screenPxRange() {
	vec2 unitRange = vec2(u_pxRange)/vec2(textureSize(u_texture, 0));
	vec2 screenTexSize = vec2(1.0)/fwidth(vUv);
	return max(0.5*dot(unitRange, screenTexSize), 1.0);
}

float tap(vec2 offsetUV, float threshold) {
	vec3 msd = texture( u_texture, offsetUV ).rgb;
	float sd = median(msd.r, msd.g, msd.b);
	float screenPxDistance = screenPxRange() * (sd - threshold);
	float alpha = clamp(screenPxDistance + 0.5, 0.0, 1.0);
	return alpha;
}

float sampleAlphaAt(vec2 centerUV, float threshold) {

	if ( u_useRGSS ) {

		// shader-based supersampling based on https://bgolus.medium.com/sharper-mipmapping-using-shader-based-supersampling-ed7aadb47bec
		// per pixel partial derivatives
		vec2 dx = dFdx(vUv);
		vec2 dy = dFdy(vUv);

		// rotated grid uv offsets
		vec2 uvOffsets = vec2(0.125, 0.375);
		vec2 offsetUV = vec2(0.0, 0.0);

		// supersampled using 2x2 rotated grid
		float alpha = 0.0;
		offsetUV.xy = centerUV + uvOffsets.x * dx + uvOffsets.y * dy;
		alpha += tap(offsetUV, threshold);
		offsetUV.xy = centerUV - uvOffsets.x * dx - uvOffsets.y * dy;
		alpha += tap(offsetUV, threshold);
		offsetUV.xy = centerUV + uvOffsets.y * dx - uvOffsets.x * dy;
		alpha += tap(offsetUV, threshold);
		offsetUV.xy = centerUV - uvOffsets.y * dx + uvOffsets.x * dy;
		alpha += tap(offsetUV, threshold);
		return alpha * 0.25;

	}

	return tap( centerUV, threshold );

}

float sampleAlpha(float threshold) {
	return sampleAlphaAt( vUv, threshold );
}

void main() {

	// MSDF glyphs are rendered on rectangular quads. At very small screen sizes,
	// antialiasing can otherwise turn the atlas' far outside field into a faint panel.
	// Keep the old 0.08 guard for normal text, but let an explicitly thick outline
	// use more of the atlas' signed-distance padding. A fixed cutoff made outline
	// widths above roughly 0.25 visually indistinguishable.
	float rawDistance = rawDistanceAt( vUv );
	float outerThreshold = 0.5 - u_weight - u_outlineWidth;
	float fieldCutoff = min( 0.08, max( 0.01, outerThreshold - 0.02 ) );
	vec2 outlineTexel = vec2( u_outlineExpand ) / vec2( textureSize( u_texture, 0 ) );
	vec2 outlineDiagonal = outlineTexel * 0.70710678;
	float outlineField = rawDistance;
	if ( u_outlineExpand > 0.001 ) {
		outlineField = max( outlineField, rawDistanceAt( vUv + vec2( outlineTexel.x, 0.0 ) ) );
		outlineField = max( outlineField, rawDistanceAt( vUv - vec2( outlineTexel.x, 0.0 ) ) );
		outlineField = max( outlineField, rawDistanceAt( vUv + vec2( 0.0, outlineTexel.y ) ) );
		outlineField = max( outlineField, rawDistanceAt( vUv - vec2( 0.0, outlineTexel.y ) ) );
		outlineField = max( outlineField, rawDistanceAt( vUv + outlineDiagonal ) );
		outlineField = max( outlineField, rawDistanceAt( vUv - outlineDiagonal ) );
		outlineField = max( outlineField, rawDistanceAt( vUv + vec2( outlineDiagonal.x, -outlineDiagonal.y ) ) );
		outlineField = max( outlineField, rawDistanceAt( vUv + vec2( -outlineDiagonal.x, outlineDiagonal.y ) ) );
	}
	// The expanded field follows only neighbouring glyph pixels. Keeping the
	// original 0.08 support cutoff here prevents the empty glyph quad from
	// becoming a solid rectangle while still allowing the silhouette to grow.
	float supportCutoff = u_outlineExpand > 0.001 ? 0.08 : fieldCutoff;
	// The cutoff's own edge, antialiased over a screen pixel: cut outright
	// (discard), a thick outline it trims gets a stair-stepped rim.
	float support = clamp( ( outlineField - supportCutoff ) / max( fwidth( outlineField ), 0.0001 ) + 0.5, 0.0, 1.0 );
	if ( support <= 0.0 ) discard;

	float fillAlpha = sampleAlpha( 0.5 - u_weight );
	float outlineThreshold = 0.5 - u_weight - u_outlineWidth;
	float outlineAlpha = sampleAlpha( outlineThreshold );
	if ( u_outlineExpand > 0.001 ) {
		outlineAlpha = max( outlineAlpha, sampleAlphaAt( vUv + vec2( outlineTexel.x, 0.0 ), outlineThreshold ) );
		outlineAlpha = max( outlineAlpha, sampleAlphaAt( vUv - vec2( outlineTexel.x, 0.0 ), outlineThreshold ) );
		outlineAlpha = max( outlineAlpha, sampleAlphaAt( vUv + vec2( 0.0, outlineTexel.y ), outlineThreshold ) );
		outlineAlpha = max( outlineAlpha, sampleAlphaAt( vUv - vec2( 0.0, outlineTexel.y ), outlineThreshold ) );
		outlineAlpha = max( outlineAlpha, sampleAlphaAt( vUv + outlineDiagonal, outlineThreshold ) );
		outlineAlpha = max( outlineAlpha, sampleAlphaAt( vUv - outlineDiagonal, outlineThreshold ) );
		outlineAlpha = max( outlineAlpha, sampleAlphaAt( vUv + vec2( outlineDiagonal.x, -outlineDiagonal.y ), outlineThreshold ) );
		outlineAlpha = max( outlineAlpha, sampleAlphaAt( vUv + vec2( -outlineDiagonal.x, outlineDiagonal.y ), outlineThreshold ) );
	}

	fillAlpha *= u_opacity * support;
	outlineAlpha *= u_opacity * support;

	// this is useful to avoid z-fighting when quads overlap because of kerning
	if ( outlineAlpha < 0.02) discard;

	float fillMix = clamp( fillAlpha / max( outlineAlpha, 0.0001 ), 0.0, 1.0 );
	gl_FragColor = vec4( mix( u_outlineColor, u_color, fillMix ), outlineAlpha );

	// u_color/u_outlineColor come from three.js Color uniforms, which
	// ColorManagement stores in the LINEAR working color space — without this,
	// a literal hex like #3F577C renders visibly darker (linear value read
	// straight as sRGB output) than the color that was actually requested.
	#include <colorspace_fragment>

	#include <clipping_planes_fragment>

}
`;

//////////////////////
// Background shaders
//////////////////////

const backgroundVertex = `
varying vec2 vUv;

#include <clipping_planes_pars_vertex>

void main() {

	vUv = uv;
	vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
	gl_Position = projectionMatrix * mvPosition;

	#include <clipping_planes_vertex>

}
`;

//

function makeBackgroundFragment(customSources: readonly string[] = [], customDeclarations = '', effectCalls = ''): string {

	return `

uniform sampler2D u_texture;
uniform vec3 u_color;
uniform float u_opacity;

uniform float u_borderRadiusTopLeft;
uniform float u_borderRadiusTopRight;
uniform float u_borderRadiusBottomLeft;
uniform float u_borderRadiusBottomRight;
uniform float u_borderWidth;
uniform vec3 u_borderColor;
uniform float u_borderOpacity;
uniform vec2 u_size;
uniform vec2 u_tSize;
uniform vec4 u_uvRect;
uniform vec4 u_slice;
uniform float u_sliceScale;
uniform float u_time;
${ customDeclarations }
uniform int u_backgroundMapping;

varying vec2 vUv;

#include <clipping_planes_pars_fragment>

${ shineGLSL }
${ blinkGLSL }
${ progressGLSL }
${ customSources.join( '\n' ) }

float getEdgeDist() {
	vec2 ndc = vec2( vUv.x * 2.0 - 1.0, vUv.y * 2.0 - 1.0 );
	vec2 planeSpaceCoord = vec2( u_size.x * 0.5 * ndc.x, u_size.y * 0.5 * ndc.y );
	vec2 corner = u_size * 0.5;
	vec2 offsetCorner = corner - abs( planeSpaceCoord );
	float innerRadDist = min( offsetCorner.x, offsetCorner.y ) * -1.0;
	if (vUv.x < 0.5 && vUv.y >= 0.5) {
		float roundedDist = length( max( abs( planeSpaceCoord ) - u_size * 0.5 + u_borderRadiusTopLeft, 0.0 ) ) - u_borderRadiusTopLeft;
		float s = step( innerRadDist * -1.0, u_borderRadiusTopLeft );
		return mix( innerRadDist, roundedDist, s );
	}
	if (vUv.x >= 0.5 && vUv.y >= 0.5) {
		float roundedDist = length( max( abs( planeSpaceCoord ) - u_size * 0.5 + u_borderRadiusTopRight, 0.0 ) ) - u_borderRadiusTopRight;
		float s = step( innerRadDist * -1.0, u_borderRadiusTopRight );
		return mix( innerRadDist, roundedDist, s );
	}
	if (vUv.x >= 0.5 && vUv.y < 0.5) {
		float roundedDist = length( max( abs( planeSpaceCoord ) - u_size * 0.5 + u_borderRadiusBottomRight, 0.0 ) ) - u_borderRadiusBottomRight;
		float s = step( innerRadDist * -1.0, u_borderRadiusBottomRight );
		return mix( innerRadDist, roundedDist, s );
	}
	if (vUv.x < 0.5 && vUv.y < 0.5) {
		float roundedDist = length( max( abs( planeSpaceCoord ) - u_size * 0.5 + u_borderRadiusBottomLeft, 0.0 ) ) - u_borderRadiusBottomLeft;
		float s = step( innerRadDist * -1.0, u_borderRadiusBottomLeft );
		return mix( innerRadDist, roundedDist, s );
	}
}

// One axis of a 9-slice: a point \`p\` units along a side \`size\` long, to texture pixels along one
// \`full\` long whose first \`low\` and last \`high\` pixels keep their size (scaled down together
// when the side is too short for both).
float sliceAxis( float p, float size, float full, float low, float high ) {
	float scale = min( u_sliceScale, size / max( ( low + high ), 1e-4 ) );
	float lowEnd = low * scale;
	float highStart = size - high * scale;
	if ( p < lowEnd ) return p / scale;
	if ( p > highStart ) return full - ( size - p ) / scale;
	return low + ( p - lowEnd ) / max( highStart - lowEnd, 1e-4 ) * ( full - low - high );
}

vec4 sampleTexture() {
	float textureRatio = u_tSize.x / u_tSize.y;
	float panelRatio = u_size.x / u_size.y;
	vec2 uv = vUv;
	if ( u_backgroundMapping == 1 ) { // contain
		if ( textureRatio < panelRatio ) { // repeat on X
			float newX = uv.x * ( panelRatio / textureRatio );
			newX += 0.5 - 0.5 * ( panelRatio / textureRatio );
			uv.x = newX;
		} else { // repeat on Y
			float newY = uv.y * ( textureRatio / panelRatio );
			newY += 0.5 - 0.5 * ( textureRatio / panelRatio );
			uv.y = newY;
		}
	} else if ( u_backgroundMapping == 3 ) { // slice: x from the left, y from the bottom (the image's bottom)
		uv.x = sliceAxis( vUv.x * u_size.x, u_size.x, u_tSize.x, u_slice.w, u_slice.y ) / u_tSize.x;
		uv.y = sliceAxis( vUv.y * u_size.y, u_size.y, u_tSize.y, u_slice.z, u_slice.x ) / u_tSize.y;
	} else if ( u_backgroundMapping == 2 ) { // cover
		if ( textureRatio < panelRatio ) { // stretch on Y
			float newY = uv.y * ( textureRatio / panelRatio );
			newY += 0.5 - 0.5 * ( textureRatio / panelRatio );
			uv.y = newY;
		} else { // stretch on X
			float newX = uv.x * ( panelRatio / textureRatio );
			newX += 0.5 - 0.5 * ( panelRatio / textureRatio );
			uv.x = newX;
		}
	}
	// contain deliberately creates coordinates outside the local 0..1 image
	// rectangle for its letterbox area. Sampling those coordinates is harmless
	// for a standalone ClampToEdge texture, but on an atlas it reads a neighbour.
	// Keep the empty area transparent before mapping into the atlas UV rectangle.
	if ( any( lessThan( uv, vec2( 0.0 ) ) ) || any( greaterThan( uv, vec2( 1.0 ) ) ) ) {
		return vec4( 0.0 );
	}
	uv = u_uvRect.xy + uv * u_uvRect.zw;
	return texture2D( u_texture, uv ).rgba;
}

void main() {

	float edgeDist = getEdgeDist();
	float change = fwidth( edgeDist );

	vec4 textureSample = sampleTexture();
	// u_color/u_borderColor come from three.js Color uniforms, which
	// ColorManagement stores in the LINEAR working color space, while
	// textureSample's bytes pass through untouched sRGB (see
	// textureHelpers.ts's colorSpace note — background textures deliberately
	// keep colorSpace at its Texture default, with no decode/encode anywhere
	// in this shader, so plain images render correctly with no tint applied).
	// Re-encoding ONLY the tint color back to sRGB here — not a blanket
	// colorspace_fragment include on the final output — keeps that pass-
	// through intact for the common untinted case while still making an
	// explicit color/borderColor (e.g. #3F577C) come out as the byte value
	// that was actually requested, instead of visibly darker.
	vec3 srgbColor = mix( 1.055 * pow( u_color, vec3( 1.0 / 2.4 ) ) - 0.055, u_color * 12.92, step( u_color, vec3( 0.0031308 ) ) );
	vec4 shadedColor = vec4( textureSample.rgb * srgbColor, textureSample.a );
	${ effectCalls }

	float alpha = smoothstep( change, 0.0, edgeDist );
	float blendedOpacity = u_opacity * shadedColor.a * alpha;

	vec4 frameColor = vec4( shadedColor.rgb, blendedOpacity );

	if ( u_borderWidth <= 0.0 ) {
		gl_FragColor = frameColor;
	} else {
		vec3 srgbBorderColor = mix( 1.055 * pow( u_borderColor, vec3( 1.0 / 2.4 ) ) - 0.055, u_borderColor * 12.92, step( u_borderColor, vec3( 0.0031308 ) ) );
		vec4 borderColor = vec4( srgbBorderColor, u_borderOpacity * alpha );
		float stp = smoothstep( edgeDist + change, edgeDist, u_borderWidth * -1.0 );
		gl_FragColor = mix( frameColor, borderColor, stp );
	}

	#include <clipping_planes_fragment>
}
`;

}
