import {
	ACESFilmicToneMapping,
	AmbientLight,
	Color,
	CylinderGeometry,
	DirectionalLight,
	Fog,
	Mesh,
	MeshStandardMaterial,
	PCFShadowMap,
	PerspectiveCamera,
	PlaneGeometry,
	Scene,
	SRGBColorSpace,
	TorusKnotGeometry,
	type WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export interface DemoThreeScene {
	readonly scene: Scene;
	readonly camera: PerspectiveCamera;
	resize(width: number, height: number): void;
	render(time: number): void;
	dispose(): void;
}

/** Three.js world rendered beneath the declarative UI in documentation demos. */
export function createDemoThreeScene(renderer: WebGLRenderer): DemoThreeScene {

	const scene = new Scene();
	scene.background = new Color( 0x15151c );
	scene.fog = new Fog( 0x15151c, 8, 18 );

	const camera = new PerspectiveCamera( 42, 1, 0.1, 40 );
	camera.position.set( 4.8, 3.2, 6.2 );

	const controls = new OrbitControls( camera, renderer.domElement );
	controls.target.set( 0, 0.65, 0 );
	controls.enableDamping = true;
	controls.dampingFactor = 0.06;
	controls.enablePan = false;
	controls.minDistance = 3.5;
	controls.maxDistance = 11;
	controls.maxPolarAngle = Math.PI * 0.48;
	controls.autoRotate = true;
	controls.autoRotateSpeed = 0.65;
	controls.update();

	const knotGeometry = new TorusKnotGeometry( 1.15, 0.38, 160, 24 );
	const knotMaterial = new MeshStandardMaterial( {
		color: 0xf69ddc,
		metalness: 0.38,
		roughness: 0.24,
	} );
	const knot = new Mesh( knotGeometry, knotMaterial );
	knot.position.y = 1.25;
	knot.castShadow = true;
	scene.add( knot );

	const pedestalGeometry = new CylinderGeometry( 1.65, 1.9, 0.45, 64 );
	const pedestalMaterial = new MeshStandardMaterial( { color: 0x292733, metalness: 0.18, roughness: 0.55 } );
	const pedestal = new Mesh( pedestalGeometry, pedestalMaterial );
	pedestal.position.y = -0.2;
	pedestal.castShadow = true;
	pedestal.receiveShadow = true;
	scene.add( pedestal );

	const floorGeometry = new PlaneGeometry( 30, 30 );
	const floorMaterial = new MeshStandardMaterial( { color: 0x111117, roughness: 0.9 } );
	const floor = new Mesh( floorGeometry, floorMaterial );
	floor.rotation.x = -Math.PI / 2;
	floor.position.y = -0.43;
	floor.receiveShadow = true;
	scene.add( floor );

	const ambient = new AmbientLight( 0x9b88b6, 1.4 );
	const key = new DirectionalLight( 0xffffff, 4.2 );
	key.position.set( 4, 7, 5 );
	key.castShadow = true;
	key.shadow.mapSize.set( 1024, 1024 );
	key.shadow.camera.near = 0.1;
	key.shadow.camera.far = 20;
	const rim = new DirectionalLight( 0xa36cff, 2.8 );
	rim.position.set( -5, 2.5, -4 );
	scene.add( ambient, key, rim );

	renderer.outputColorSpace = SRGBColorSpace;
	renderer.toneMapping = ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.15;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = PCFShadowMap;

	return {
		scene,
		camera,
		resize: (width, height) => {

			camera.aspect = width / height;
			camera.updateProjectionMatrix();

		},
		render: time => {

			knot.rotation.x = time * 0.00018;
			knot.rotation.y = time * 0.00028;
			controls.update();
			renderer.render( scene, camera );

		},
		dispose: () => {

			controls.dispose();
			knotGeometry.dispose();
			knotMaterial.dispose();
			pedestalGeometry.dispose();
			pedestalMaterial.dispose();
			floorGeometry.dispose();
			floorMaterial.dispose();

		},
	};

}
