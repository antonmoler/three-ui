import {
	Color,
	DoubleSide,
	DynamicDrawUsage,
	InstancedBufferAttribute,
	InstancedMesh,
	Object3D,
	PlaneGeometry,
	ShaderMaterial,
	type Mesh,
} from 'three';

import View from '../widgets/View.js';
import { registerUIComponent } from './registry.js';
import type {
	UIComponentFrame,
	UIComponentLifecycle,
	UIParticle,
	UIParticleOptions,
	UIParticleRange,
	UIParticleRenderer,
	UIParticleSpawnContext,
	UIResolvedSize,
	UIViewport,
} from './types.js';

const TAU = Math.PI * 2;
const DEFAULT_COLORS = [ '#ff5a5a', '#ffd23f', '#4fd964', '#4fb6f5', '#b05aff', '#ff8f3f', '#ff5aa0' ] as const;

function ranged(value: UIParticleRange | undefined, fallback: UIParticleRange, random: () => number): number {

	const resolved = value ?? fallback;
	return typeof resolved === 'number' ? resolved : resolved[ 0 ] + ( resolved[ 1 ] - resolved[ 0 ] ) * random();

}

function validateRange(name: string, value: UIParticleRange | undefined): void {

	if ( value === undefined ) return;
	const values = typeof value === 'number' ? [ value ] : value;
	if ( values.some( item => !Number.isFinite( item ) ) ) throw new RangeError( `Particle ${ name } must contain finite numbers` );
	if ( values.length === 2 && values[ 1 ]! < values[ 0 ]! ) throw new RangeError( `Particle ${ name } maximum must be greater than or equal to its minimum` );

}

/** Default colored-quad renderer: every alive particle is uploaded in one draw call. */
export class UIInstancedParticleRenderer implements UIParticleRenderer {

	readonly object: InstancedMesh;
	private readonly geometry = new PlaneGeometry( 1, 1 );
	private readonly colors: InstancedBufferAttribute;
	private readonly material = new ShaderMaterial( {
		transparent: true,
		depthTest: false,
		depthWrite: false,
		side: DoubleSide,
		vertexShader: /* glsl */`
			attribute vec3 particleColor;
			varying vec3 vParticleColor;

			void main() {
				vParticleColor = particleColor;
				vec4 worldPosition = instanceMatrix * vec4( position, 1.0 );
				gl_Position = projectionMatrix * modelViewMatrix * worldPosition;
			}
		`,
		fragmentShader: /* glsl */`
			varying vec3 vParticleColor;

			void main() {
				gl_FragColor = vec4( vParticleColor, 1.0 );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
	} );
	private readonly transform = new Object3D();
	private readonly color = new Color();
	/** Color value last written to each instance slot; parsing is skipped while it is unchanged. */
	private readonly slotColors: unknown[];
	private drawnCount = 0;

	constructor(capacity: number) {

		this.slotColors = new Array( capacity );
		this.colors = new InstancedBufferAttribute( new Float32Array( capacity * 3 ), 3 );
		this.colors.setUsage( DynamicDrawUsage );
		this.geometry.setAttribute( 'particleColor', this.colors );
		this.object = new InstancedMesh( this.geometry, this.material, capacity );
		this.object.count = 0;
		this.object.frustumCulled = false;
		this.object.instanceMatrix.setUsage( DynamicDrawUsage );

	}

	draw(particles: readonly UIParticle[]): void {

		const count = particles.length;
		// Nothing alive now or last frame: skip the buffer re-upload.
		if ( count === 0 && this.drawnCount === 0 ) return;
		this.drawnCount = count;
		this.object.count = count;
		let colorsChanged = false;
		for ( let index = 0; index < count; index++ ) {

			const particle = particles[ index ]!;
			this.transform.position.set( particle.x, particle.y, 0 );
			this.transform.rotation.set( 0, 0, particle.rotation );
			this.transform.scale.set( particle.width, particle.height, 1 );
			this.transform.updateMatrix();
			this.object.setMatrixAt( index, this.transform.matrix );
			// Color strings are parsed only when a slot's color changes (swap-remove, spawn, onUpdate).
			// (A Color object may be mutated in place, so objects are always rewritten.)
			if ( typeof particle.color === 'object' || this.slotColors[ index ] !== particle.color ) {

				this.slotColors[ index ] = particle.color;
				this.color.set( particle.color ).toArray( this.colors.array, index * 3 );
				colorsChanged = true;

			}

		}
		if ( count > 0 ) this.object.instanceMatrix.needsUpdate = true;
		if ( colorsChanged ) this.colors.needsUpdate = true;

	}

	setRenderOrder(order: number): void { this.object.renderOrder = order; }

	dispose(): void {

		this.geometry.dispose();
		this.material.dispose();

	}

}

/**
 * Registers the `type: 'Particles'` component. Optional: mount() also loads it
 * on demand, but registering up front keeps mounting synchronous.
 */
export function registerParticles(): void {

	registerUIComponent( 'Particles', ( { descriptor } ) => new UIParticleSystem( descriptor.particles ) );

}

/** Dynamic declarative UI component shared by confetti and future custom effects. */
export class UIParticleSystem extends View implements UIComponentLifecycle {

	private readonly options: UIParticleOptions;
	private readonly particles: UIParticle[] = [];
	private readonly particleRenderer: UIParticleRenderer;
	private readonly random: () => number;
	private readonly capacity: number;
	private boundsWidth = 1;
	private boundsHeight = 1;
	private accumulator = 0;
	private emitting: boolean;
	private disposed = false;
	/** Particles handed to the renderer last frame. */
	private drawnCount = 0;
	/** Reused per-frame payload for `onUpdate` (no allocation per particle). */
	private readonly updateFrame = { delta: 0, time: 0, width: 1, height: 1 };

	constructor(options: UIParticleOptions = {}, random: () => number = Math.random) {

		super( { width: 1, height: 1, backgroundOpacity: 0 } );
		const capacity = options.capacity ?? 128;
		const rate = options.rate ?? 20;
		if ( !Number.isInteger( capacity ) || capacity <= 0 ) throw new RangeError( 'Particle capacity must be a positive integer' );
		if ( !Number.isFinite( rate ) || rate < 0 ) throw new RangeError( 'Particle rate must be a finite non-negative number' );
		for ( const [ name, value ] of Object.entries( {
			lifetime: options.lifetime,
			size: options.size,
			aspectRatio: options.aspectRatio,
			velocityX: options.velocityX,
			velocityY: options.velocityY,
			rotation: options.rotation,
			angularVelocity: options.angularVelocity,
			swayAmplitude: options.swayAmplitude,
			swaySpeed: options.swaySpeed,
		} ) ) validateRange( name, value );
		this.options = options;
		this.capacity = capacity;
		this.random = random;
		this.emitting = options.autoplay ?? false;
		this.particleRenderer = options.renderer?.( capacity ) ?? new UIInstancedParticleRenderer( capacity );
		this.add( this.particleRenderer.object );
		this.clipWithBlock( this.particleRenderer.object );

	}

	/** Its renderer's meshes are cut off by an overflow: 'hidden' above, as its block would be. */
	private clipWithBlock(object: Object3D): void {

		object.traverse( child => {

			const mesh = child as Mesh;
			if ( !mesh.isMesh ) return;
			const before = mesh.onBeforeRender;
			mesh.onBeforeRender = ( ...args: Parameters<Mesh['onBeforeRender']> ) => {

				this.updateClippingPlanes();
				const planes = this.clippingPlanes?.length ? this.clippingPlanes : null;
				for ( const material of Array.isArray( mesh.material ) ? mesh.material : [ mesh.material ] ) material.clippingPlanes = planes;
				before.apply( mesh, args );

			};

		} );

	}

	private spawnOne(): void {

		if ( this.particles.length >= this.capacity ) return;
		const random = this.random;
		const width = ranged( this.options.size, [ 8, 14 ], random );
		const height = width * ranged( this.options.aspectRatio, [ 0.5, 1.3 ], random );
		const spawn = this.options.spawn ?? 'top';
		let x = 0;
		let y = 0;
		if ( spawn === 'top' || spawn === 'bottom' || spawn === 'area' ) x = ( random() - 0.5 ) * this.boundsWidth;
		if ( spawn === 'top' ) y = this.boundsHeight / 2 + height / 2;
		else if ( spawn === 'bottom' ) y = -this.boundsHeight / 2 - height / 2;
		else if ( spawn === 'area' ) y = ( random() - 0.5 ) * this.boundsHeight;
		const colors = this.options.colors?.length ? this.options.colors : DEFAULT_COLORS;
		const particle: UIParticle = {
			x,
			y,
			vx: ranged( this.options.velocityX, [ -30, 30 ], random ),
			vy: ranged( this.options.velocityY, [ -180, -90 ], random ),
			rotation: ranged( this.options.rotation, [ 0, TAU ], random ),
			angularVelocity: ranged( this.options.angularVelocity, [ -4, 4 ], random ),
			width,
			height,
			age: 0,
			lifetime: ranged( this.options.lifetime, [ 4, 7 ], random ),
			color: colors[ Math.floor( random() * colors.length ) ]!,
			phase: random() * TAU,
			swayAmplitude: ranged( this.options.swayAmplitude, 0, random ),
			swaySpeed: ranged( this.options.swaySpeed, 0, random ),
		};
		const context: UIParticleSpawnContext = { width: this.boundsWidth, height: this.boundsHeight, random };
		this.options.onSpawn?.( particle, context );
		if ( particle.lifetime <= 0 ) return;
		this.particles.push( particle );

	}

	onUIFrame(frame: UIComponentFrame): void {

		if ( this.disposed ) return;
		// Idle emitter whose empty state was already drawn: no per-frame work.
		if ( !this.emitting && this.particles.length === 0 && this.drawnCount === 0 ) return;
		const delta = Math.min( Math.max( frame.delta, 0 ), 0.05 );
		if ( this.emitting ) {

			this.accumulator += delta * ( this.options.rate ?? 20 );
			while ( this.accumulator >= 1 && this.particles.length < this.capacity ) {

				this.accumulator -= 1;
				this.spawnOne();

			}

		}
		const accelerationX = this.options.accelerationX ?? 0;
		const accelerationY = this.options.accelerationY ?? -90;
		const onUpdate = this.options.onUpdate;
		const updateFrame = this.updateFrame;
		if ( onUpdate ) {

			updateFrame.delta = delta;
			updateFrame.time = frame.time;
			updateFrame.width = this.boundsWidth;
			updateFrame.height = this.boundsHeight;

		}
		for ( let index = this.particles.length - 1; index >= 0; index-- ) {

			const particle = this.particles[ index ]!;
			particle.age += delta;
			if ( particle.age >= particle.lifetime ) {

				const last = this.particles.pop()!;
				if ( index < this.particles.length ) this.particles[ index ] = last;
				continue;

			}
			particle.vx += accelerationX * delta;
			particle.vy += accelerationY * delta;
			const sway = Math.sin( particle.phase + frame.time * particle.swaySpeed ) * particle.swayAmplitude;
			particle.x += ( particle.vx + sway ) * delta;
			particle.y += particle.vy * delta;
			particle.rotation += particle.angularVelocity * delta;
			onUpdate?.( particle, updateFrame );

		}
		this.particleRenderer.draw( this.particles );
		this.drawnCount = this.particles.length;

	}

	onUIResize(size: UIResolvedSize, _viewport: UIViewport): void {

		this.boundsWidth = size.w;
		this.boundsHeight = size.h;

	}

	onUIRenderOrder(order: number): void {

		if ( this.particleRenderer.setRenderOrder ) this.particleRenderer.setRenderOrder( order );
		else this.particleRenderer.object.traverse( object => { object.renderOrder = order; } );

	}

	onUIPlay(): void { this.emitting = true; }

	onUIStop(clear = false): void {

		this.emitting = false;
		this.accumulator = 0;
		if ( clear ) {

			this.particles.length = 0;
			this.particleRenderer.draw( this.particles );
			this.drawnCount = 0;

		}

	}

	onUIDispose(): void {

		if ( this.disposed ) return;
		this.disposed = true;
		this.particles.length = 0;
		this.particleRenderer.dispose();

	}

	/** Current packed particle count, useful for diagnostics and custom tooling. */
	get activeParticleCount(): number { return this.particles.length; }

}
