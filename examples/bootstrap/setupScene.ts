import {
	Mesh,
	MeshStandardMaterial,
	Scene,
	SphereGeometry,
} from 'three';

export function setupScene(scene: Scene): Mesh<SphereGeometry, MeshStandardMaterial> {

	const sphere = new Mesh(
		new SphereGeometry( 1.15, 64, 32 ),
		new MeshStandardMaterial( {
			color: 0x4aa8ff,
			roughness: 0.28,
			metalness: 0.18,
		} ),
	);
	sphere.castShadow = true;
	scene.add( sphere );
	return sphere;

}
