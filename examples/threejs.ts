import {
	AmbientLight,
	Color,
	DirectionalLight,
	Mesh,
	MeshStandardMaterial,
	OrthographicCamera,
	PerspectiveCamera,
	Scene,
	SphereGeometry,
	WebGLRenderer,
} from 'three';
import type { UIViewport } from '../src/declarative/index.js';

export interface ThreeSphereScene {
	readonly renderer: WebGLRenderer;
	readonly worldScene: Scene;
	readonly worldCamera: PerspectiveCamera;
	readonly uiScene: Scene;
	readonly uiCamera: OrthographicCamera;
	readonly sphere: Mesh<SphereGeometry, MeshStandardMaterial>;
	readonly viewport: UIViewport;
	resize(): UIViewport;
	render(time: number, dt: number): void;
	dispose(): void;
}

function readViewport(canvas: HTMLCanvasElement): UIViewport {

	const rect = canvas.getBoundingClientRect();
	const w = rect.width || window.innerWidth;
	const h = rect.height || window.innerHeight;
	return { w, h, s: Math.min( w / 390, h / 844 ) };

}

/** Shared Three.js playground used by the different UI example variations. */
export function createThreeSphereScene(canvas: HTMLCanvasElement): ThreeSphereScene {

	let viewport = readViewport( canvas );
	const renderer = new WebGLRenderer( { canvas, antialias: true, alpha: false } );
	renderer.setPixelRatio( Math.min( window.devicePixelRatio, 2 ) );
	renderer.setSize( viewport.w, viewport.h, false );

	const worldScene = new Scene();
	worldScene.background = new Color( 0x101827 );
	const worldCamera = new PerspectiveCamera( 45, viewport.w / viewport.h, 0.1, 100 );
	worldCamera.position.set( 0, 0.2, 5 );

	const sphereGeometry = new SphereGeometry( 1.15, 64, 32 );
	const sphereMaterial = new MeshStandardMaterial( {
		color: 0x4aa8ff,
		roughness: 0.28,
		metalness: 0.18,
	} );
	const sphere = new Mesh( sphereGeometry, sphereMaterial );
	worldScene.add( sphere );

	const ambientLight = new AmbientLight( 0x7a9bc7, 0.75 );
	const keyLight = new DirectionalLight( 0xffffff, 3.2 );
	keyLight.position.set( 3, 4, 5 );
	const rimLight = new DirectionalLight( 0x5b65ff, 1.8 );
	rimLight.position.set( -4, 1, -2 );
	worldScene.add( ambientLight, keyLight, rimLight );

	const uiScene = new Scene();
	const uiCamera = new OrthographicCamera(
		-viewport.w / 2,
		viewport.w / 2,
		viewport.h / 2,
		-viewport.h / 2,
		-1,
		1,
	);

	return {
		renderer,
		worldScene,
		worldCamera,
		uiScene,
		uiCamera,
		sphere,
		get viewport() { return viewport; },
		resize: () => {

			viewport = readViewport( canvas );
			renderer.setPixelRatio( Math.min( window.devicePixelRatio, 2 ) );
			renderer.setSize( viewport.w, viewport.h, false );
			worldCamera.aspect = viewport.w / viewport.h;
			worldCamera.updateProjectionMatrix();
			uiCamera.left = -viewport.w / 2;
			uiCamera.right = viewport.w / 2;
			uiCamera.top = viewport.h / 2;
			uiCamera.bottom = -viewport.h / 2;
			uiCamera.updateProjectionMatrix();
			return viewport;

		},
		render: (time, dt) => {

			sphere.rotation.y += dt * 0.55;
			sphere.rotation.x = Math.sin( time * 0.0004 ) * 0.12;
			renderer.autoClear = true;
			renderer.render( worldScene, worldCamera );
			renderer.autoClear = false;
			renderer.clearDepth();
			renderer.render( uiScene, uiCamera );

		},
		dispose: () => {

			sphereGeometry.dispose();
			sphereMaterial.dispose();
			renderer.dispose();

		},
	};

}
