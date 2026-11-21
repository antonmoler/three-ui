import { PlaneGeometry, Mesh, type Material } from 'three';

/**
 * Returns a basic plane mesh.
 */
export default class Frame extends Mesh {

	constructor(material: Material) {

		const geometry = new PlaneGeometry();

		super( geometry, material );

		this.castShadow = true;
		this.receiveShadow = true;

		this.name = 'MeshUI-Frame';

	}

}
