import { AmbientLight, DirectionalLight, Scene } from 'three';

export function setupLighting(scene: Scene): void {

	const ambient = new AmbientLight( 0x7a9bc7, 1.2 );
	const key = new DirectionalLight( 0xffffff, 3.2 );
	key.position.set( 3, 4, 5 );
	key.castShadow = true;

	const rim = new DirectionalLight( 0x5b65ff, 1.8 );
	rim.position.set( -4, 1, -2 );
	scene.add( ambient, key, rim );

}
