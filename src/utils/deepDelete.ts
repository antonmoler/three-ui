import type { Object3D, Material, BufferGeometry } from 'three';
import UpdateManager, { type UpdatableComponent } from '../components/core/UpdateManager.js';

interface Disposable extends Object3D {
	material?: Material;
	geometry?: BufferGeometry;
}

/** Recursively erase THE CHILDREN of the passed object */
function deepDelete(object3D: Object3D): void {

	// from the end: remove() splices the array being walked
	for ( let i = object3D.children.length - 1; i >= 0; i-- ) {

		const child = object3D.children[ i ]!;

		if ( child.children.length > 0 ) deepDelete( child );

		object3D.remove( child );

		UpdateManager.disposeOf( child as unknown as UpdatableComponent );

		const disposable = child as Disposable;
		if ( disposable.material ) disposable.material.dispose();

		// the frames' plane geometry is one shared by every frame
		if ( disposable.geometry && !disposable.geometry.userData.sharedUIGeometry ) disposable.geometry.dispose();

	}

}

export default deepDelete;
