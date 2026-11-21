import type { Object3D, Material, BufferGeometry } from 'three';
import UpdateManager, { type UpdatableComponent } from '../components/core/UpdateManager.js';

interface Disposable extends Object3D {
	material?: Material;
	geometry?: BufferGeometry;
}

/** Recursively erase THE CHILDREN of the passed object */
function deepDelete(object3D: Object3D): void {

	object3D.children.forEach( ( child ) => {

		if ( child.children.length > 0 ) deepDelete( child );

		object3D.remove( child );

		UpdateManager.disposeOf( child as unknown as UpdatableComponent );

		const disposable = child as Disposable;
		if ( disposable.material ) disposable.material.dispose();

		if ( disposable.geometry ) disposable.geometry.dispose();

	} );

	object3D.children = [];

}

export default deepDelete;
