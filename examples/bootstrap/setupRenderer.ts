import {
	PCFShadowMap,
	PerspectiveCamera,
	SRGBColorSpace,
	WebGLRenderer,
} from 'three';

export interface RendererSetup {
	camera: PerspectiveCamera;
	renderer: WebGLRenderer;
	pixelRatio(): number;
}

export function setupRenderer(width: number, height: number): RendererSetup {

	const camera = new PerspectiveCamera( 55, width / height, 0.1, 100 );
	const renderer = new WebGLRenderer( { antialias: true } );
	const pixelRatio = (): number => Math.min( window.devicePixelRatio || 1, 2 );

	renderer.setPixelRatio( pixelRatio() );
	renderer.setSize( width, height );
	renderer.localClippingEnabled = true;
	renderer.autoClear = false;
	renderer.info.autoReset = false;
	renderer.outputColorSpace = SRGBColorSpace;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = PCFShadowMap;
	renderer.domElement.style.touchAction = 'none';

	const app = document.getElementById( 'app' );
	if ( !app ) throw new Error( 'Example container #app was not found' );
	app.appendChild( renderer.domElement );
	return { camera, renderer, pixelRatio };

}
