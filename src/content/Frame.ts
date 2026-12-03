import { PlaneGeometry, Mesh, type Material } from 'three';

/**
 * The unit plane every frame draws (scaled to its block's size): one geometry,
 * one GPU buffer, for all of them. Flagged so disposing a UI leaves it alone.
 */
let sharedGeometry: PlaneGeometry | undefined;

function frameGeometry(): PlaneGeometry {

	if ( !sharedGeometry ) {

		sharedGeometry = new PlaneGeometry();
		sharedGeometry.userData.sharedUIGeometry = true;

	}
	return sharedGeometry;

}

/**
 * Returns a basic plane mesh. It neither casts nor receives shadows: a UI panel
 * isn't scenery (and would cost a draw in every shadow map).
 */
export default class Frame extends Mesh {

	constructor(material: Material) {

		super( frameGeometry(), material );

		this.name = 'MeshUI-Frame';

	}

}
