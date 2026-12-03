import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector2, type Object3D, type Plane } from 'three';

/** What a node's shadow (or glow) is, resolved to world units. */
export interface ShadowSpec {
	color: Color;
	opacity: number;
	/** Softness: how far the edge fades out, either side of it. */
	blur: number;
	/** How much bigger than the box, every side. */
	spread: number;
	/** Moved from under the box: x right, y down. */
	offsetX: number;
	offsetY: number;
	radius: number;
}

const geometry = new PlaneGeometry( 1, 1 );

const vertexShader = /* glsl */`
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`;

// A rounded box's signed distance, faded out over the blur either side of its edge.
const fragmentShader = /* glsl */`
uniform vec2 u_mesh;
uniform vec2 u_box;
uniform float u_radius;
uniform float u_blur;
uniform vec3 u_color;
uniform float u_opacity;
varying vec2 vUv;
float roundedBox( vec2 p, vec2 half, float radius ) {
	vec2 q = abs( p ) - half + radius;
	return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - radius;
}
void main() {
	vec2 p = ( vUv - 0.5 ) * u_mesh;
	float d = roundedBox( p, u_box * 0.5, u_radius );
	float alpha = 1.0 - smoothstep( -u_blur, u_blur, d );
	vec3 srgb = mix( 1.055 * pow( u_color, vec3( 1.0 / 2.4 ) ) - 0.055, u_color * 12.92, step( u_color, vec3( 0.0031308 ) ) );
	gl_FragColor = vec4( srgb, alpha * u_opacity );
}`;

/**
 * A soft rounded box under a node: a drop shadow, or (no offset, a bright colour) a glow. A child
 * of the node's block, so it shows, moves and scales with it; drawn just before it.
 */
export class UIShadow extends Mesh<PlaneGeometry, ShaderMaterial> {

	private readonly uniforms = {
		u_mesh: { value: new Vector2( 1, 1 ) },
		u_box: { value: new Vector2( 1, 1 ) },
		u_radius: { value: 0 },
		u_blur: { value: 0 },
		u_color: { value: new Color( 0x000000 ) },
		u_opacity: { value: 1 },
	};
	private baseOpacity = 1;
	/** Its node's groupOpacity, from the root down (set by UIRoot before each render). */
	groupOpacity = 1;

	constructor(private readonly owner: Object3D) {

		super( geometry, undefined );
		this.material = new ShaderMaterial( {
			uniforms: this.uniforms, vertexShader, fragmentShader,
			transparent: true, depthTest: false, depthWrite: false,
		} );
		this.name = 'UI-Shadow';
		// Not a layout child.
		this.raycast = () => undefined;
		// Fades with its node: an opacity style or tween sets the block's fontOpacity either way.
		this.onBeforeRender = () => {

			const owner = this.owner as unknown as { fontOpacity?: number; clippingPlanes?: Plane[]; updateClippingPlanes?(): void };
			this.uniforms.u_opacity.value = this.baseOpacity * ( owner.fontOpacity ?? 1 ) * this.groupOpacity;
			// Cut off with its node by an overflow: 'hidden' above (drawn before it: its planes now).
			owner.updateClippingPlanes?.();
			this.material.clippingPlanes = owner.clippingPlanes?.length ? owner.clippingPlanes : null;

		};

	}

	/** Lays it out for a box `width` × `height`, drawn under the node's own `renderOrder`. */
	update(spec: ShadowSpec, width: number, height: number, renderOrder: number): void {

		const box = new Vector2( width + spec.spread * 2, height + spec.spread * 2 );
		const mesh = new Vector2( box.x + spec.blur * 2, box.y + spec.blur * 2 );
		this.uniforms.u_box.value.copy( box );
		this.uniforms.u_mesh.value.copy( mesh );
		this.uniforms.u_radius.value = Math.min( spec.radius + spec.spread, box.x / 2, box.y / 2 );
		this.uniforms.u_blur.value = Math.max( spec.blur, 1e-4 );
		this.uniforms.u_color.value.copy( spec.color );
		this.baseOpacity = spec.opacity;
		this.scale.set( mesh.x, mesh.y, 1 );
		this.position.set( spec.offsetX, -spec.offsetY, -0.0001 );
		this.renderOrder = renderOrder - 0.5;
		this.visible = true;

	}

	/** Frees its material (its geometry is shared). */
	release(): void {

		this.material.dispose();

	}

}
