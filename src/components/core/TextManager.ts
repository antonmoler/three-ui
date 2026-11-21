import { type Mesh } from 'three';
import MSDFText, { type GlyphDimensionOptions, type GlyphDimensions, type TextBuildContext } from '../../text/msdf/MSDFText.js';
import type { Constructor } from '../../utils/mix';
import type { MeshUIComponentInstance } from './MeshUIComponent';
import type { MaterialManagerInstance } from './MaterialManager';
import type { Glyph } from '../../utils/inline-layout/types';

/** A text mesh with the clipping-plane onBeforeRender hook this manager wires up. */
type TextMesh = Mesh & { onBeforeRender: () => void };

export interface TextManagerInstance {
	inlines: Glyph[];
	createText(): TextMesh;
	getGlyphDimensions(options: GlyphDimensionOptions & { textType: string }): GlyphDimensions | undefined;
	getGlyphPairKerning(textType: string, font: Parameters<typeof MSDFText.getGlyphPairKerning>[ 0 ], glyphPair: string): number | undefined;
}

/**

Job:
- Routing the request for Text dimensions and Text creation depending on Text type.

Knows:
- this component's textType attribute

Note:
Only one Text type is natively supported by the library at the moment,
but the architecture allows you to easily stick in your custom Text type.
More information here :
https://github.com/felixmariotto/three-mesh-ui/wiki/Using-a-custom-text-type

 */
export default function TextManager<TBase extends Constructor<MeshUIComponentInstance & MaterialManagerInstance>>(Base: TBase): TBase & Constructor<TextManagerInstance> {

	class TextManagerMixin extends Base {

		declare inlines: Glyph[];

		createText(): TextMesh {

			const component = this;

			const mesh = ( () => {

				switch ( this.getTextType() ) {

					case 'MSDF':
						return MSDFText.buildText.call( this as unknown as TextBuildContext );

					default:
						console.warn( `'${ this.getTextType() }' is not a supported text type.\nSee https://github.com/felixmariotto/three-mesh-ui/wiki/Using-a-custom-text-type` );
						return undefined;

				}

			} )() as TextMesh | undefined;

			if ( !mesh ) throw new Error( `createText(): unsupported textType '${ this.getTextType() }'` );

			const uiRenderOrder = ( component as unknown as { userData?: { uiRenderOrder?: unknown } } ).userData?.uiRenderOrder;
			if ( typeof uiRenderOrder === 'number' ) {

				mesh.renderOrder = uiRenderOrder + 0.5;
				for ( const material of Array.isArray( mesh.material ) ? mesh.material : [ mesh.material ] ) {

					material.depthTest = false;
					material.depthWrite = false;

				}

			} else mesh.renderOrder = Infinity;

			// This is for hiddenOverflow to work
			mesh.onBeforeRender = function () {

				const clippable = component as unknown as { updateClippingPlanes?: () => void };
				if ( clippable.updateClippingPlanes ) {

					clippable.updateClippingPlanes();

				}

			};

			return mesh;

		}

		/**
		 * Called by Text to get the dimensions of a particular glyph,
		 * in order for InlineManager to compute its position
		 */
		getGlyphDimensions(options: GlyphDimensionOptions & { textType: string }): GlyphDimensions | undefined {

			switch ( options.textType ) {

				case 'MSDF':

					return MSDFText.getGlyphDimensions( options );

				default:
					console.warn( `'${ options.textType }' is not a supported text type.\nSee https://github.com/felixmariotto/three-mesh-ui/wiki/Using-a-custom-text-type` );
					return undefined;

			}

		}


		/**
		 * Called by Text to get the amount of kerning for pair of glyph
		 */
		getGlyphPairKerning(textType: string, font: Parameters<typeof MSDFText.getGlyphPairKerning>[ 0 ], glyphPair: string): number | undefined {

			switch ( textType ) {

				case 'MSDF':

					return MSDFText.getGlyphPairKerning( font, glyphPair );

				default:
					console.warn( `'${ textType }' is not a supported text type.\nSee https://github.com/felixmariotto/three-mesh-ui/wiki/Using-a-custom-text-type` );
					return undefined;

			}

		}
	}

	return TextManagerMixin as unknown as TBase & Constructor<TextManagerInstance>;

}
