import { Color, CanvasTexture, type Texture } from 'three';
import { START as justifyContent } from './block-layout/JustifyContent';
import { CENTER as alignItems } from './block-layout/AlignItems';
import { COLUMN as contentDirection } from './block-layout/ContentDirection';
import { CENTER as textAlign } from './inline-layout/TextAlign';
import { PRE_LINE as whiteSpace } from './inline-layout/Whitespace';

interface DefaultsShape {
	container: unknown;
	fontFamily: string | null;
	fontSize: number;
	fontKerning: string;
	bestFit: string;
	offset: number;
	interLine: number;
	breakOn: string;
	whiteSpace: string;
	contentDirection: string;
	alignItems: string;
	justifyContent: string;
	textAlign: string;
	textType: string;
	fontColor: Color;
	fontOpacity: number;
	fontWeight: number;
	fontOutlineWidth: number;
	fontOutlineExpand: number;
	fontOutlineColor: Color;
	fontPXRange: number;
	fontSupersampling: boolean;
	borderRadius: number;
	borderWidth: number;
	borderColor: Color;
	borderOpacity: number;
	backgroundSize: string;
	backgroundColor: Color;
	backgroundWhiteColor: Color;
	backgroundOpacity: number;
	backgroundOpaqueOpacity: number;
	getDefaultTexture: () => Texture;
	hiddenOverflow: boolean;
	letterSpacing: number;
}

/** List the default values of the lib components */
const DEFAULTS: DefaultsShape = {
	container: null,
	fontFamily: null,
	fontSize: 0.05,
	fontKerning: 'normal', // FontKerning would act like css : "none"|"normal"|"auto"("auto" not yet implemented)
	bestFit: 'none',
	offset: 0.01,
	interLine: 0.01,
	breakOn: '- ,.:?!' + String.fromCharCode( 10 ), // added a friendly-break newline too, same as upstream's '- ,.:?!\n'
	whiteSpace,
	contentDirection,
	alignItems,
	justifyContent,
	textAlign,
	textType: 'MSDF',
	fontColor: new Color( 0xffffff ),
	fontOpacity: 1,
	fontWeight: 0,
	fontOutlineWidth: 0,
	fontOutlineExpand: 0,
	fontOutlineColor: new Color( 0x000000 ),
	fontPXRange: 4,
	fontSupersampling: true,
	borderRadius: 0.01,
	borderWidth: 0,
	borderColor: new Color( 'black' ),
	borderOpacity: 1,
	backgroundSize: 'cover',
	backgroundColor: new Color( 0x222222 ),
	backgroundWhiteColor: new Color( 0xffffff ),
	backgroundOpacity: 0.8,
	backgroundOpaqueOpacity: 1.0,
	// this default value is a function to avoid initialization issues (see issue #126)
	getDefaultTexture,
	hiddenOverflow: false,
	letterSpacing: 0
};

export default DEFAULTS;

//

let defaultTexture: ( Texture & { isDefault?: boolean } ) | undefined;

function getDefaultTexture(): Texture {

	if ( !defaultTexture ) {

		const ctx = document.createElement( 'canvas' ).getContext( '2d' )!;
		ctx.canvas.width = 1;
		ctx.canvas.height = 1;
		ctx.fillStyle = '#ffffff';
		ctx.fillRect( 0, 0, 1, 1 );
		defaultTexture = new CanvasTexture( ctx.canvas ) as CanvasTexture & { isDefault?: boolean };
		defaultTexture.isDefault = true;

	}

	return defaultTexture;

}
