import { afterEach, describe, expect, test } from 'bun:test';
import { Scene, Texture, TextureLoader, Vector3 } from 'three';

import {
	GsapUIAnimationDriver,
	UIParticleSystem,
	createUI,
	createUIState,
	defineUI,
	mountUI,
	registerUIComponent,
	state,
	type UIAnimation,
	type UIAnimationContext,
	type UIAnimationDriver,
	type UIAnimationPlaybackOptions,
	type UIRoot,
} from '../src/declarative/index.js';
import Block from '../src/components/Block.js';
import { watchUIBinding } from '../src/declarative/UIState.js';
import { createMuteController, WebAudioLoopPlayer } from '../examples/web-audio.js';

if ( typeof document === 'undefined' ) {

	const canvas = { width: 0, height: 0 };
	const context = { canvas, fillStyle: '', fillRect: () => undefined };
	Object.defineProperty( globalThis, 'document', {
		value: { createElement: () => ( { getContext: () => context } ) },
		configurable: true,
	} );

}

class AnimationSpy implements UIAnimationDriver {

	plays: { context: UIAnimationContext; animation: UIAnimation; options?: UIAnimationPlaybackOptions }[] = [];
	applies: { context: UIAnimationContext; state: UIAnimation['to'] }[] = [];
	stops: Block[] = [];

	play(context: UIAnimationContext, animation: UIAnimation, options?: UIAnimationPlaybackOptions): void {

		this.plays.push( { context, animation, options } );

	}
	apply(context: UIAnimationContext, state: UIAnimation['to']): void {

		this.applies.push( { context, state } );

	}
	stop(block: Block): void { this.stops.push( block ); }
	rebases: UIAnimationContext[] = [];
	rebase(context: UIAnimationContext): void { this.rebases.push( context ); }

}

function texture(width: number, height: number): Texture {

	const result = new Texture();
	result.image = { width, height };
	return result;

}

const mounted: UIRoot[] = [];

afterEach( () => {

	for ( const ui of mounted ) ui.destroy();
	mounted.length = 0;

} );

describe( 'declarative UI tree and layout', () => {

	test( 'builds Panel/Image/Button children and resolves anchors and aspect ratios', async () => {

		const ui = createUI( {
			type: 'Panel',
			id: 'screen',
			style: { width: '100%', height: '100%', opacity: 0 },
			children: [
				{
					type: 'Image',
					id: 'logo',
					image: texture( 300, 100 ),
					style: { position: 'absolute', width: 120, aspectRatio: 3, left: 20, top: 20 },
				},
				{
					type: 'Button',
					id: 'sound',
					image: texture( 64, 64 ),
					style: { position: 'absolute', width: 56, aspectRatio: 1, right: 20, bottom: 20 },
				},
			],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );

		const screen = ui.find( 'screen' )!;
		const logo = ui.find( 'logo' )!;
		const sound = ui.find( 'sound' )!;
		expect( screen.children ).toHaveLength( 2 );
		expect( logo.size ).toEqual( { w: 120, h: 40 } );
		expect( logo.block.position.x ).toBeCloseTo( -115 );
		expect( logo.block.position.y ).toBeCloseTo( 382 );
		expect( sound.block.position.x ).toBeCloseTo( 147 );
		expect( sound.block.position.y ).toBeCloseTo( -374 );
		expect( sound.block.getBackgroundOpacity() ).toBe( 1 );

	} );

	test( 'skips a repeated resize when the viewport did not change', async () => {

		const animations = new AnimationSpy();
		const ui = createUI( { type: 'Panel', id: 'screen', style: { width: '100%', height: '100%' } } );
		mounted.push( ui );
		const viewport = { w: 390, h: 844, s: 1 };
		await ui.mount( new Scene(), { viewport, animationDriver: animations } );
		// Resize no longer stops tweens; it rebases them onto the new layout.
		const rebasesAfterMount = animations.rebases.length;

		ui.resize( { ...viewport } );
		expect( animations.rebases ).toHaveLength( rebasesAfterMount );

		ui.resize( { w: 844, h: 390, s: 1 } );
		expect( animations.rebases ).toHaveLength( rebasesAfterMount + 1 );
		expect( animations.stops ).toHaveLength( 0 );

	} );

	test( 'uses zIndex for rendering and pointer priority independently of child order', async () => {

		const pressed: string[] = [];
		const ui = createUI( {
			type: 'Panel',
			id: 'stack',
			style: { width: 200, height: 200 },
			children: [
				{
					type: 'Button', id: 'front',
					style: { position: 'absolute', width: 100, height: 100, zIndex: 2 },
					events: { press: () => pressed.push( 'front' ) },
				},
				{
					type: 'Button', id: 'back',
					style: { position: 'absolute', width: 100, height: 100, zIndex: -1 },
					events: { press: () => pressed.push( 'back' ) },
				},
			],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );

		const front = ui.find( 'front' )!.block;
		const back = ui.find( 'back' )!.block;
		expect( front.frame.renderOrder ).toBeGreaterThan( back.frame.renderOrder );
		const material = Array.isArray( front.frame.material ) ? front.frame.material[ 0 ]! : front.frame.material;
		expect( material.depthTest ).toBeFalse();
		expect( material.depthWrite ).toBeFalse();
		expect( ui.pointerDown( 0, 0 ) ).toBeTrue();
		expect( ui.pointerUp( 0, 0 ) ).toBeTrue();
		expect( pressed ).toEqual( [ 'front' ] );

	} );

	test( 'constrains dimensions with parent percentages and scaled numeric pixels', async () => {

		const ui = createUI( {
			type: 'Panel',
			style: { width: '100%', height: '100%' },
			children: [
				{
					type: 'Panel', id: 'minimum',
					style: { position: 'absolute', width: '2%', minWidth: '5%', height: 20, minHeight: 30 },
				},
				{
					type: 'Panel', id: 'maximum',
					style: { position: 'absolute', width: '90%', maxWidth: 50, height: '90%', maxHeight: '50%' },
				},
				{
					type: 'Panel', id: 'aspect',
					style: { position: 'absolute', width: '90%', maxWidth: 200, aspectRatio: 2 },
				},
			],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 1000, h: 600, s: 2 }, animationDriver: new AnimationSpy() } );

		expect( ui.find( 'minimum' )!.size ).toEqual( { w: 50, h: 60 } );
		expect( ui.find( 'maximum' )!.size ).toEqual( { w: 100, h: 300 } );
		expect( ui.find( 'aspect' )!.size ).toEqual( { w: 400, h: 200 } );

	} );

	test( 'keeps explicit px anchors fixed when only viewport height changes', async () => {

		const ui = createUI( {
			type: 'Panel',
			style: { width: '100%', height: '100%' },
			children: [
				{
					type: 'Image', id: 'fixed-logo', image: texture( 300, 100 ),
					style: { position: 'absolute', left: '20px', top: '20px', width: '30%' },
				},
			],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 1000, h: 600, s: 1 }, animationDriver: new AnimationSpy() } );
		const logo = ui.find( 'fixed-logo' )!;
		const initialX = logo.block.position.x;

		ui.resize( { w: 1000, h: 300, s: 0.5 } );

		expect( logo.size ).toEqual( { w: 300, h: 100 } );
		expect( logo.block.position.x ).toBe( initialX );
		expect( logo.block.position.x - ( -500 + logo.size.w / 2 ) ).toBe( 20 );

	} );

	test( 'stretches an absolute node between opposing insets when size is omitted', async () => {

		const ui = createUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ {
				type: 'Panel', id: 'rail',
				style: { position: 'absolute', left: 40, right: '20px', top: 10, bottom: 30 },
			} ],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 500, h: 300, s: 1 }, animationDriver: new AnimationSpy() } );
		const rail = ui.find( 'rail' )!;
		expect( rail.size ).toEqual( { w: 440, h: 260 } );
		expect( rail.block.position.x ).toBeCloseTo( 10 );
		expect( rail.block.position.y ).toBeCloseTo( 10 );

	} );

	test( 'merges responsive breakpoint styles again on every resize', async () => {

		const ui = createUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ {
				type: 'Image', id: 'adaptive', image: texture( 300, 100 ),
				style: { position: 'absolute', width: 120, left: 20, top: 20 },
				responsive: {
					portrait: { width: '80%', top: 40 },
					landscape: { width: '30%', left: 40, top: 10 },
				},
			} ],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const adaptive = ui.find( 'adaptive' )!;
		expect( adaptive.size ).toEqual( { w: 312, h: 104 } );
		expect( adaptive.block.position.x ).toBeCloseTo( -19 );
		expect( adaptive.block.position.y ).toBeCloseTo( 330 );

		ui.resize( { w: 844, h: 390, s: 1 } );
		expect( adaptive.size.w ).toBeCloseTo( 253.2 );
		expect( adaptive.size.h ).toBeCloseTo( 84.4 );
		expect( adaptive.block.position.x ).toBeCloseTo( -255.4 );
		expect( adaptive.block.position.y ).toBeCloseTo( 142.8 );

	} );

	test( 'switches responsive image opacity in both orientation directions', async () => {

		const ui = createUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [
				{
					type: 'Image', id: 'portrait-logo', image: texture( 100, 100 ),
					style: { width: 100, opacity: 1 }, responsive: { landscape: { opacity: 0 } },
				},
				{
					type: 'Image', id: 'landscape-logo', image: texture( 300, 100 ),
					style: { width: 100, opacity: 0 }, responsive: { landscape: { opacity: 1 } },
				},
			],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		expect( ui.find( 'portrait-logo' )!.block.getBackgroundOpacity() ).toBe( 1 );
		expect( ui.find( 'landscape-logo' )!.block.getBackgroundOpacity() ).toBe( 0 );

		ui.resize( { w: 844, h: 390, s: 1 } );
		expect( ui.find( 'portrait-logo' )!.block.getBackgroundOpacity() ).toBe( 0 );
		expect( ui.find( 'landscape-logo' )!.block.getBackgroundOpacity() ).toBe( 1 );

		ui.resize( { w: 390, h: 844, s: 1 } );
		expect( ui.find( 'portrait-logo' )!.block.getBackgroundOpacity() ).toBe( 1 );
		expect( ui.find( 'landscape-logo' )!.block.getBackgroundOpacity() ).toBe( 0 );

	} );

	test( 'positions an arbitrary element by aligning its own anchor to another element', async () => {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [
				{
					type: 'Button', id: 'destination',
					style: { position: 'absolute', left: 40, top: 120, width: 180, height: 70 },
				},
				{
					type: 'Image', id: 'pointer',
					style: { position: 'absolute', width: 100, height: 100 },
				},
			],
		} );
		mounted.push( ui.root );
		await ui.root.mount( ui.scene, { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );

		ui.element( 'pointer' ).setPosition( {
			target: 'destination',
			anchor: 'center',
			selfAnchor: { x: 0.28, y: 0.18 },
			offset: { x: 10, y: -5 },
		} );
		const destination = ui.get( 'destination' )!;
		const pointer = ui.get( 'pointer' )!;
		const expected = destination.block.localToWorld( new Vector3( 10, 5, 0 ) );
		const actual = pointer.block.localToWorld( new Vector3(
			( 0.28 - 0.5 ) * pointer.size.w,
			( 0.5 - 0.18 ) * pointer.size.h,
			0,
		) );

		expect( actual.x ).toBeCloseTo( expected.x );
		expect( actual.y ).toBeCloseTo( expected.y );

	} );

	test( 'attached elements follow their target after movement and responsive relayout', async () => {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [
				{ type: 'Panel', id: 'target', style: { position: 'absolute', right: '20px', bottom: '20px', width: 80, height: 40 } },
				{ type: 'Panel', id: 'badge', style: { position: 'absolute', width: 20, height: 20 } },
			],
		} );
		mounted.push( ui.root );
		await ui.root.mount( ui.scene, { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const badge = ui.element( 'badge' ).attachTo( { target: 'target', anchor: 'top-right' } );

		ui.root.resize( { w: 844, h: 390, s: 0.46 } );
		badge.updateAttachment();
		const target = ui.get( 'target' )!;
		const targetCorner = target.block.localToWorld( new Vector3( target.size.w / 2, target.size.h / 2, 0 ) );
		const badgeCenter = ui.get( 'badge' )!.block.getWorldPosition( new Vector3() );
		expect( badgeCenter.x ).toBeCloseTo( targetCorner.x );

		expect( badgeCenter.y ).toBeCloseTo( targetCorner.y );

		ui.root.setRuntimePosition( 'target', -120, 60 );
		badge.updateAttachment();
		const movedCorner = target.block.localToWorld( new Vector3( target.size.w / 2, target.size.h / 2, 0 ) );
		const movedBadge = ui.get( 'badge' )!.block.getWorldPosition( new Vector3() );
		expect( movedBadge.x ).toBeCloseTo( movedCorner.x );
		expect( movedBadge.y ).toBeCloseTo( movedCorner.y );

		// Starting timeline-style movement must release the persistent target;
		// otherwise the attachment update would fight the tween every frame.
		badge.runMove( { x: 100, y: 100, space: 'viewport' }, { duration: 1 } );
		badge.stopMotion();
		const detachedX = ui.get( 'badge' )!.block.position.x;
		target.block.position.x += 40;
		badge.updateAttachment();
		expect( ui.get( 'badge' )!.block.position.x ).toBeCloseTo( detachedX );

	} );

	test( 'loads a URL image, infers its height, and relayouts on resize', async () => {

		const loaded = texture( 400, 200 );
		const loader = {
			load: (_url: string, onLoad: (value: Texture) => void) => {

				queueMicrotask( () => onLoad( loaded ) );
				return loaded;

			},
		} as unknown as TextureLoader;
		const ui = createUI( {
			type: 'Image',
			id: 'hero',
			image: '/ui/hero.webp',
			style: { width: '50%', position: 'absolute', right: 10, top: 10 },
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), {
			viewport: { w: 400, h: 800, s: 1 },
			textureLoader: loader,
			animationDriver: new AnimationSpy(),
		} );

		expect( ui.find( 'hero' )!.size ).toEqual( { w: 200, h: 100 } );
		ui.resize( { w: 800, h: 400, s: 1 } );
		expect( ui.find( 'hero' )!.size ).toEqual( { w: 400, h: 200 } );
		expect( ui.find( 'hero' )!.block.position.x ).toBeCloseTo( 190 );

	} );

	test( 'disposes a texture that finishes loading after the UI was destroyed', async () => {

		const loaded = texture( 128, 64 );
		let disposed = 0;
		loaded.dispose = () => { disposed++; };
		let finishLoad: (value: Texture) => void = () => undefined;
		const loader = {
			load: (_url: string, onLoad: (value: Texture) => void) => {

				finishLoad = onLoad;
				return loaded;

			},
		} as unknown as TextureLoader;
		const scene = new Scene();
		const ui = createUI( { type: 'Image', id: 'late-image', image: '/slow.webp', style: { width: 100 } } );
		const mounting = ui.mount( scene, {
			viewport: { w: 390, h: 844, s: 1 },
			textureLoader: loader,
			animationDriver: new AnimationSpy(),
		} );

		expect( scene.children ).toHaveLength( 1 );
		ui.destroy();
		expect( scene.children ).toHaveLength( 0 );
		finishLoad( loaded );
		await mounting;

		expect( disposed ).toBe( 1 );
		expect( ui.find( 'late-image' ) ).toBeUndefined();

	} );

	test( 'supports custom registered component types', async () => {

		registerUIComponent( 'TestBadge', () => new Block( { width: 1, height: 1 } ) );
		const ui = createUI( { type: 'TestBadge', id: 'badge', style: { width: 30, height: 20 } } );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		expect( ui.find( 'badge' )!.size ).toEqual( { w: 30, h: 20 } );

	} );

	test( 'runs declarative particles through the shared UI lifecycle', async () => {

		const ui = createUI( {
			type: 'Panel',
			style: { width: 200, height: 100 },
			children: [ {
				type: 'Particles',
				id: 'confetti',
				style: { position: 'absolute', width: '100%', height: '100%' },
				particles: { capacity: 4, rate: 40, lifetime: 10 },
			} ],
		} );
		mounted.push( ui );
		const viewport = { w: 390, h: 844, s: 1 };
		await ui.mount( new Scene(), { viewport, animationDriver: new AnimationSpy() } );
		const particles = ui.find( 'confetti' )!.block as UIParticleSystem;

		ui.playEffect( 'confetti' );
		ui.updateComponents( { delta: 0.05, time: 1, viewport } );
		expect( particles.activeParticleCount ).toBe( 2 );

		ui.stopEffect( 'confetti' );
		ui.updateComponents( { delta: 0.05, time: 1.05, viewport } );
		expect( particles.activeParticleCount ).toBe( 2 );

		ui.stopEffect( 'confetti', true );
		expect( particles.activeParticleCount ).toBe( 0 );
		expect( () => ui.playEffect( 'screen-that-is-not-an-effect' ) ).toThrow();

	} );

	test( 'preloads named image variants and switches them synchronously', async () => {

		const soundOn = texture( 64, 64 );
		const soundOff = texture( 64, 64 );
		const ui = createUI( {
			type: 'Button',
			id: 'sound',
			image: soundOn,
			variants: { unmuted: soundOn, muted: soundOff },
			style: { width: 56, height: 56 },
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );

		ui.setVariant( 'sound', 'muted' );
		expect( ui.find( 'sound' )!.block.getBackgroundTexture() ).toBe( soundOff );
		ui.setVariant( 'sound', 'unmuted' );
		expect( ui.find( 'sound' )!.block.getBackgroundTexture() ).toBe( soundOn );

	} );

	test( 'maps declarative imageFit to the underlying texture mapping mode', async () => {

		const ui = createUI( {
			type: 'Image',
			id: 'portrait',
			image: texture( 64, 128 ),
			style: { width: 120, height: 80, imageFit: 'contain' },
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );

		expect( ui.find( 'portrait' )!.block.getBackgroundSize() ).toBe( 'contain' );
		expect( ui.find( 'portrait' )!.block.backgroundMaterial!.fragmentShader ).toContain(
			'any( lessThan( uv, vec2( 0.0 ) ) )',
		);

	} );

	test( 'does not rebuild text when setText receives the current value', async () => {

		const ui = createUI( {
			type: 'Panel',
			id: 'progress-label',
			text: '68%',
			style: { width: 80, height: 24 },
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );

		const block = ui.find( 'progress-label' )!.block;
		const originalSet = block.set.bind( block );
		let contentUpdates = 0;
		block.set = options => {

			if ( options.content !== undefined ) contentUpdates++;
			originalSet( options );

		};

		ui.setText( 'progress-label', '68%' );
		expect( contentUpdates ).toBe( 0 );
		ui.setText( 'progress-label', '69%' );
		expect( contentUpdates ).toBe( 1 );
		ui.setText( 'progress-label', '69%' );
		expect( contentUpdates ).toBe( 1 );

	} );

	test( 'maps React Native-like text styles into scaled mesh text properties', async () => {

		const ui = createUI( {
			type: 'Panel',
			id: 'styled-text-host',
			style: {
				width: 100,
				height: 30,
				fontSize: 20,
				fontWeight: '700',
				color: '#ffcc00',
				textAlign: 'right',
				letterSpacing: 2,
				textStrokeWidth: 1,
				textStrokeColor: '#101010',
			},
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 2 }, animationDriver: new AnimationSpy() } );

		const block = ui.find( 'styled-text-host' )!.block;
		expect( block.getFontSize() ).toBe( 40 );
		expect( block.getFontWeight() ).toBeCloseTo( 0.08 );
		expect( block.getFontColor().getHexString() ).toBe( 'ffcc00' );
		expect( block.getTextAlign() ).toBe( 'right' );
		expect( block.getLetterSpacing() ).toBeCloseTo( 0.1 );
		expect( block.getFontOutlineWidth() ).toBeCloseTo( 0.05 );
		expect( block.getFontOutlineColor().getHexString() ).toBe( '101010' );

	} );

	test( 'resolves percentage font sizes from the parent width', async () => {

		const ui = createUI( {
			type: 'Panel',
			style: { width: 200, height: 100 },
			children: [ {
				type: 'Panel', id: 'relative-font',
				style: { position: 'absolute', width: '100%', height: '100%', fontSize: '10%' },
			} ],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );

		expect( ui.find( 'relative-font' )!.block.getFontSize() ).toBe( 20 );
		ui.resize( { w: 390, h: 844, s: 0.5 } );
		expect( ui.find( 'relative-font' )!.block.getFontSize() ).toBe( 10 );

	} );

	test( 'uses one atlas texture with a per-node UV region and original aspect ratio', async () => {

		const atlas = texture( 1024, 512 );
		const loader = {
			load: (_url: string, onLoad: (value: Texture) => void) => {

				queueMicrotask( () => onLoad( atlas ) );
				return atlas;

			},
		} as unknown as TextureLoader;
		const ui = createUI( {
			type: 'Image',
			id: 'logo',
			image: { src: '/ui-atlas.webp', width: 300, height: 100, uv: [ 0.1, 0.2, 0.3, 0.2 ] },
			style: { width: 150 },
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), {
			viewport: { w: 390, h: 844, s: 1 },
			textureLoader: loader,
			animationDriver: new AnimationSpy(),
		} );

		const logo = ui.find( 'logo' )!;
		expect( logo.block.getBackgroundTexture() ).toBe( atlas );
		expect( logo.block.getBackgroundUV() ).toEqual( [ 0.1, 0.2, 0.3, 0.2 ] );
		expect( logo.size ).toEqual( { w: 150, h: 50 } );

	} );

	test( 'configures and updates a declarative shine shader', async () => {

		const ui = createUI( {
			type: 'Button',
			id: 'shiny',
			style: { width: 160, height: 70 },
			shader: {
				type: 'shine',
				color: '#ffe9a8',
				opacity: 0.72,
				width: 0.18,
				angle: 24,
				speed: 0.62,
			},
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const uniforms = ui.find( 'shiny' )!.block.backgroundUniforms;

		expect( uniforms.u_shaderType.value ).toBe( 1 );
		expect( uniforms.u_shineColor.value.getHex() ).toBe( 0xffe9a8 );
		expect( uniforms.u_shineOpacity.value ).toBe( 0.72 );
		expect( uniforms.u_shineWidth.value ).toBe( 0.18 );
		expect( uniforms.u_shineAngle.value ).toBe( 24 );
		expect( uniforms.u_shineSpeed.value ).toBe( 0.62 );
		ui.updateShaders( 3.25 );
		expect( uniforms.u_shaderTime.value ).toBe( 3.25 );

	} );

	test( 'builds a custom shader with inferred uniforms and a frame updater', async () => {

		const ui = createUI( {
			type: 'Panel',
			id: 'custom-shader',
			style: { width: 160, height: 70 },
			shader: {
				type: 'custom',
				uniforms: { u_strength: 0.25 },
				fragment: 'vec4 applyCustomShader(vec4 color, vec2 uv) { return vec4(mix(color.rgb, vec3(1.0), u_strength), color.a); }',
				update: ({ time, uniforms }) => { uniforms.u_strength!.value = time / 10; },
			},
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const block = ui.find( 'custom-shader' )!.block;
		const material = block.backgroundMaterial!;

		expect( material.fragmentShader ).toContain( 'uniform float u_strength;' );
		expect( material.fragmentShader ).toContain( 'vec4 applyCustomShader' );
		expect( material.uniforms.u_strength!.value ).toBe( 0.25 );
		ui.updateShaders( 5 );
		expect( material.uniforms.u_time!.value ).toBe( 5 );
		expect( material.uniforms.u_strength!.value ).toBe( 0.5 );

	} );

	test( 'composes multiple shaders in their declared order', async () => {

		const ui = createUI( {
			type: 'Button',
			id: 'multi-shader',
			style: { width: 160, height: 70 },
			shader: [
				{ type: 'shine', speed: 0.6 },
				{ type: 'blink', color: '#ffeeaa', opacity: 0.2, speed: 1.2 },
			],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const block = ui.find( 'multi-shader' )!.block;
		const uniforms = block.backgroundUniforms;
		const fragment = block.backgroundMaterial!.fragmentShader;

		expect( uniforms.u_shineSpeed.value ).toBe( 0.6 );
		expect( uniforms.u_blinkColor.value.getHex() ).toBe( 0xffeeaa );
		expect( uniforms.u_blinkOpacity.value ).toBe( 0.2 );
		expect( uniforms.u_blinkSpeed.value ).toBe( 1.2 );
		expect( fragment.indexOf( 'shadedColor = applyShineShader' ) ).toBeLessThan( fragment.indexOf( 'shadedColor = applyBlinkShader' ) );

	} );

	test( 'plays a manual shader from local time zero and disables it after duration', async () => {

		const ui = createUI( {
			type: 'Button',
			id: 'manual-shader',
			style: { width: 160, height: 70 },
			shader: {
				name: 'hover-shine',
				type: 'shine',
				playback: { autoplay: false, loop: false, duration: 0.8 },
			},
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const uniforms = ui.find( 'manual-shader' )!.block.backgroundMaterial!.uniforms;

		expect( uniforms.u_effectActive0!.value ).toBe( 0 );
		ui.playShader( 'manual-shader', 'hover-shine' );
		ui.updateShaders( 10 );
		expect( uniforms.u_effectActive0!.value ).toBe( 1 );
		expect( uniforms.u_effectTime0!.value ).toBe( 0 );
		ui.updateShaders( 10.4 );
		expect( uniforms.u_effectTime0!.value ).toBeCloseTo( 0.4 );
		ui.updateShaders( 10.9 );
		expect( uniforms.u_effectActive0!.value ).toBe( 0 );

		ui.playShader( 'manual-shader', 'hover-shine' );
		ui.updateShaders( 20 );
		expect( uniforms.u_effectTime0!.value ).toBe( 0 );

	} );

	test( 'updates horizontal and vertical progress shader uniforms without rebuilding materials', async () => {

		const ui = createUI( {
			type: 'Panel',
			style: { width: 200, height: 200 },
			children: [
				{
					type: 'Panel',
					id: 'horizontal-progress',
					style: { width: 160, height: 20 },
					shader: { name: 'fill', type: 'progress', value: 0.25, direction: 'horizontal', color: '#44ee77' },
				},
				{
					type: 'Panel',
					id: 'vertical-progress',
					style: { width: 20, height: 160 },
					shader: { name: 'fill', type: 'progress', value: 0.6, direction: 'vertical', color: '#44aaff' },
				},
			],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const horizontal = ui.find( 'horizontal-progress' )!.block.backgroundMaterial!;
		const vertical = ui.find( 'vertical-progress' )!.block.backgroundMaterial!;
		const originalMaterial = horizontal;

		expect( horizontal.fragmentShader ).toContain( 'applyProgressShader' );
		expect( horizontal.uniforms.u_effectValue0!.value ).toBe( 0.25 );
		expect( horizontal.uniforms.u_effectDirection0!.value ).toBe( 0 );
		expect( vertical.uniforms.u_effectValue0!.value ).toBe( 0.6 );
		expect( vertical.uniforms.u_effectDirection0!.value ).toBe( 1 );

		ui.setShaderProgress( 'horizontal-progress', 'fill', 0.8 );
		expect( horizontal.uniforms.u_effectValue0!.value ).toBe( 0.8 );
		expect( ui.find( 'horizontal-progress' )!.block.backgroundMaterial ).toBe( originalMaterial );
		ui.setShaderProgress( 'horizontal-progress', 'fill', 2 );
		expect( horizontal.uniforms.u_effectValue0!.value ).toBe( 1 );

	} );

} );

describe( 'declarative animations and input', () => {

	test( 'Web Audio autoplay retries context resume without creating a second source', async () => {

		let resumes = 0;
		let sources = 0;
		const context = {
			state: 'suspended',
			currentTime: 0,
			destination: {},
			resume: async function(this: { state: string }) { resumes++; this.state = 'running'; },
			createGain: () => ( {
				gain: {
					value: 1,
					cancelScheduledValues: () => undefined,
					setTargetAtTime: () => undefined,
					setValueAtTime: () => undefined,
					linearRampToValueAtTime: () => undefined,
				},
				connect: () => undefined,
				disconnect: () => undefined,
			} ),
			createBufferSource: () => {

				sources++;
				return { buffer: null, loop: false, connect: () => undefined, disconnect: () => undefined, start: () => undefined, stop: () => undefined };

			},
		} as unknown as AudioContext;
		const player = new WebAudioLoopPlayer( context, { buffer: {} as AudioBuffer } );

		player.start();
		await Promise.resolve();
		( context as unknown as { state: string } ).state = 'suspended';
		player.start();
		await Promise.resolve();
		expect( resumes ).toBe( 2 );
		expect( sources ).toBe( 1 );
		player.dispose();

	} );

	test( 'mute controller alternates muted state and reports each change', () => {

		const changes: boolean[] = [];
		const mute = createMuteController( false, value => changes.push( value ) );
		expect( mute.isMuted() ).toBeFalse();
		expect( mute.toggle() ).toBeTrue();
		expect( mute.toggle() ).toBeFalse();
		expect( changes ).toEqual( [ true, false ] );

	} );

	test( 'plays nested enter animations from the descriptor', async () => {

		const animations = new AnimationSpy();
		const ui = createUI( {
			type: 'Panel',
			animation: { enter: { from: { opacity: 0 }, to: { opacity: 1 }, duration: 0.3 } },
			children: [ {
				type: 'Button',
				style: { width: 100, height: 40 },
				animation: { enter: { from: { scale: 0 }, to: { scale: 1 }, duration: 0.4 } },
			} ],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: animations } );
		ui.enter();

		expect( animations.plays ).toHaveLength( 2 );
		expect( animations.plays[ 0 ]!.animation.to ).toEqual( { opacity: 1 } );
		expect( animations.plays[ 1 ]!.animation.to ).toEqual( { scale: 1 } );

	} );

	test( 'mounts in one call and lets external logic animate one element', async () => {

		const animations = new AnimationSpy();
		const ui = await mountUI( new Scene(), {
			type: 'Panel',
			id: 'screen',
			animation: { enter: { to: { opacity: 1 }, duration: 0.3 } },
			children: [ {
				type: 'Button',
				id: 'cta',
				style: { width: 100, height: 40 },
				animation: { enter: { to: { scale: 1 }, duration: 0.4 } },
			} ],
		}, { viewport: { w: 390, h: 844, s: 1 }, animationDriver: animations } );
		mounted.push( ui );

		expect( ui.animate( 'cta', 'enter' ) ).toBeTrue();
		expect( ui.animate( 'missing', 'enter' ) ).toBeFalse();
		expect( animations.plays ).toHaveLength( 1 );
		expect( animations.plays[ 0 ]!.animation.to ).toEqual( { scale: 1 } );

	} );

	test( 'routes a pointer press to the topmost declarative Button', async () => {

		let presses = 0;
		let starts = 0;
		let ends = 0;
		const ui = createUI( {
			type: 'Panel',
			style: { width: 300, height: 200 },
			children: [ {
				type: 'Button',
				id: 'cta',
				style: { width: 120, height: 50 },
				events: {
					press: () => presses++,
					pressStart: () => starts++,
					pressEnd: () => ends++,
				},
			} ],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const position = ui.find( 'cta' )!.block.getWorldPosition( new Vector3() );

		expect( ui.pointerDown( position.x, position.y ) ).toBeTrue();
		expect( ui.pointerUp( position.x, position.y ) ).toBeTrue();
		expect( { presses, starts, ends } ).toEqual( { presses: 1, starts: 1, ends: 1 } );

	} );

	test( 'finishes a press animation before resetting and confirming a quick tap', async () => {

		let presses = 0;
		const animations = new AnimationSpy();
		const ui = createUI( {
			type: 'Button',
			id: 'animated-button',
			style: { width: 120, height: 50 },
			animation: {
				press: { from: { scale: 1 }, to: { scale: 0.9 }, duration: 0.2 },
			},
			events: { press: () => presses++ },
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: animations } );
		const position = ui.find( 'animated-button' )!.block.getWorldPosition( new Vector3() );

		ui.pointerDown( position.x, position.y );
		ui.pointerUp( position.x, position.y );
		expect( presses ).toBe( 0 );
		expect( animations.applies ).toHaveLength( 0 );

		animations.plays[ 0 ]!.options!.onComplete!();
		expect( presses ).toBe( 1 );
		expect( animations.applies.at( -1 )!.state ).toEqual( { scale: 1 } );

	} );

	test( 'finishes press and release before switching an image variant', async () => {

		const first = texture( 64, 64 );
		const second = texture( 64, 64 );
		const animations = new AnimationSpy();
		const ui = createUI( {
			type: 'Button',
			id: 'variant-button',
			image: first,
			variants: { first, second },
			style: { width: 64, height: 64 },
			animation: {
				press: { from: { scale: 1 }, to: { scale: 0.9 }, duration: 0.08 },
				release: { from: { scale: 0.9 }, to: { scale: 1 }, duration: 0.08 },
			},
			events: { press: ({ target }) => target.setVariant( 'second' ) },
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: animations } );
		const block = ui.find( 'variant-button' )!.block;
		const position = block.getWorldPosition( new Vector3() );

		ui.pointerDown( position.x, position.y );
		ui.pointerUp( position.x, position.y );
		expect( block.getBackgroundTexture() ).toBe( first );

		animations.plays[ 0 ]!.options!.onComplete!();
		expect( animations.plays[ 1 ]!.animation ).toBe( ui.descriptor.animation!.release! );
		expect( block.getBackgroundTexture() ).toBe( first );
		expect( ui.pointerDown( position.x, position.y ) ).toBeTrue();
		expect( animations.plays ).toHaveLength( 2 );

		animations.plays[ 1 ]!.options!.onComplete!();
		expect( block.getBackgroundTexture() ).toBe( second );
		expect( animations.applies.at( -1 )!.state ).toEqual( { scale: 1 } );

	} );

	test( 'lays out responsive children in an equal two-column grid', async () => {

		const ui = createUI( {
			type: 'Panel',
			id: 'grid',
			style: { width: 200, height: 200, display: 'grid', gridTemplateColumns: 2, gap: 20 },
			children: Array.from( { length: 4 }, ( _, index ) => ( {
				type: 'Button',
				id: `cell-${ index }`,
				style: { width: '100%', height: '100%' },
			} ) ),
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );

		expect( ui.find( 'cell-0' )!.size ).toEqual( { w: 90, h: 90 } );
		expect( ui.find( 'cell-0' )!.block.position.toArray().slice( 0, 2 ) ).toEqual( [ -55, 55 ] );
		expect( ui.find( 'cell-3' )!.block.position.toArray().slice( 0, 2 ) ).toEqual( [ 55, -55 ] );

	} );

	test( 'navigates a focusable grid with arrows, confirms with Enter, and bubbles Escape', async () => {

		const focused: string[] = [];
		const blurred: string[] = [];
		const confirmed: string[] = [];
		let escaped = 0;
		const item = (id: string) => ( {
			type: 'Button' as const,
			id,
			focusable: true,
			style: { width: '100%' as const, height: '100%' as const },
			events: {
				focus: () => focused.push( id ),
				blur: () => blurred.push( id ),
				press: () => confirmed.push( id ),
			},
		} );
		const ui = createUI( {
			type: 'Panel',
			id: 'modal',
			style: { width: 200, height: 200, display: 'grid', gridTemplateColumns: 2, gap: 20 },
			events: {
				keyDown: event => {

					if ( event.key === 'Escape' ) escaped++;

				},
			},
			children: [ item( 'one' ), item( 'two' ), item( 'three' ), item( 'four' ) ],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );

		ui.focus( 'one' );
		expect( ui.keyDown( 'ArrowRight' ) ).toBeTrue();
		expect( ui.keyDown( 'ArrowDown' ) ).toBeTrue();
		expect( focused ).toEqual( [ 'one', 'two', 'four' ] );
		expect( blurred ).toEqual( [ 'one', 'two' ] );
		expect( ui.keyDown( 'Enter' ) ).toBeTrue();
		expect( confirmed ).toEqual( [ 'four' ] );
		expect( ui.keyDown( 'Escape' ) ).toBeTrue();
		expect( escaped ).toBe( 1 );

	} );

	test( 'fires hover enter once, starts its shader, and fires leave outside', async () => {

		let enters = 0;
		let leaves = 0;
		const animations = new AnimationSpy();
		const ui = createUI( {
			type: 'Button',
			id: 'hover-button',
			style: { width: 140, height: 60 },
			shader: { name: 'hover-shine', type: 'shine', playback: { autoplay: false, duration: 0.8 } },
			animation: {
				'hover-in': { to: { scale: 1.1 }, duration: 0.2 },
				'hover-out': { to: { scale: 1 }, duration: 0.2 },
			},
			events: {
				pointerEnter: ({ target }) => {

					enters++;
					target.animate( 'hover-in' );
					target.playShader( 'hover-shine' );

				},
				pointerLeave: ({ target }) => {

					leaves++;
					target.animate( 'hover-out' );

				},
			},
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: animations } );
		const node = ui.find( 'hover-button' )!;
		const position = node.block.getWorldPosition( new Vector3() );

		expect( ui.pointerMove( position.x, position.y ) ).toBeTrue();
		ui.pointerMove( position.x, position.y );
		expect( enters ).toBe( 1 );
		expect( animations.plays.at( -1 )!.animation ).toBe( ui.descriptor.animation![ 'hover-in' ]! );
		ui.updateShaders( 1 );
		expect( node.block.backgroundMaterial!.uniforms.u_effectActive0!.value ).toBe( 1 );

		expect( ui.pointerMove( Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY ) ).toBeFalse();
		expect( leaves ).toBe( 1 );
		expect( animations.plays.at( -1 )!.animation ).toBe( ui.descriptor.animation![ 'hover-out' ]! );

	} );

	test( 'lets a component update its own image variant without global state', async () => {

		const soundOn = texture( 64, 64 );
		const soundOff = texture( 64, 64 );
		let muted = false;
		const ui = createUI( {
			type: 'Button',
			id: 'sound',
			image: soundOn,
			variants: { unmuted: soundOn, muted: soundOff },
			style: { width: 56, height: 56 },
			events: {
				press: ({ target }) => {

					muted = !muted;
					target.setVariant( muted ? 'muted' : 'unmuted' );

				},
			},
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const block = ui.find( 'sound' )!.block;
		const position = block.getWorldPosition( new Vector3() );

		ui.pointerDown( position.x, position.y );
		ui.pointerUp( position.x, position.y );
		expect( block.getBackgroundTexture() ).toBe( soundOff );
		ui.pointerDown( position.x, position.y );
		ui.pointerUp( position.x, position.y );
		expect( block.getBackgroundTexture() ).toBe( soundOn );

	} );

	test( 'does not invent an opacity effect for buttons', async () => {

		const buttonImage = texture( 120, 50 );
		const ui = createUI( {
			type: 'Button',
			id: 'button',
			image: buttonImage,
			style: { width: 120, height: 50 },
			events: { press: () => undefined },
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const button = ui.find( 'button' )!;
		const position = button.block.getWorldPosition( new Vector3() );

		expect( button.block.getBackgroundOpacity() ).toBe( 1 );
		ui.pointerDown( position.x, position.y );
		expect( button.block.getBackgroundOpacity() ).toBe( 1 );
		ui.pointerUp( position.x, position.y );
		expect( button.block.getBackgroundOpacity() ).toBe( 1 );

	} );

	test( 'registers button behavior outside the layout', async () => {

		let presses = 0;
		const ui = createUI( {
			type: 'Button',
			id: 'play-now',
			style: { width: 120, height: 50 },
		} );
		ui.onPress( 'play-now', () => presses++ );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const position = ui.find( 'play-now' )!.block.getWorldPosition( new Vector3() );

		ui.pointerDown( position.x, position.y );
		ui.pointerUp( position.x, position.y );
		expect( presses ).toBe( 1 );

	} );

	test( 'does not let invisible nodes intercept pointer input', async () => {

		let visiblePresses = 0;
		let hiddenPresses = 0;
		const ui = createUI( {
			type: 'Panel',
			style: { width: 200, height: 100 },
			children: [
				{
					type: 'Button',
					id: 'visible',
					style: { position: 'absolute', width: 120, height: 60 },
					events: { press: () => visiblePresses++ },
				},
				{
					type: 'Button',
					id: 'hidden',
					visible: false,
					style: { position: 'absolute', width: 120, height: 60 },
					events: { press: () => hiddenPresses++ },
				},
			],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: new AnimationSpy() } );
		const position = ui.find( 'visible' )!.block.getWorldPosition( new Vector3() );

		ui.pointerDown( position.x, position.y );
		ui.pointerUp( position.x, position.y );
		expect( visiblePresses ).toBe( 1 );
		expect( hiddenPresses ).toBe( 0 );

	} );

	test( 'a visible modal blocks lower input and repeated activation does not replay enter', async () => {

		let lowerPresses = 0;
		const animations = new AnimationSpy();
		const ui = createUI( {
			type: 'Panel',
			style: { width: 300, height: 200 },
			children: [
				{
					type: 'Button',
					id: 'lower-button',
					style: { position: 'absolute', width: 80, height: 50 },
					events: { press: () => lowerPresses++ },
				},
				{
					type: 'Panel',
					id: 'modal',
					visible: false,
					modal: true,
					style: { position: 'absolute', width: 160, height: 120 },
					animation: {
						enter: { from: { scale: 0.8 }, to: { scale: 1 }, duration: 0.2 },
						exit: { to: { scale: 0.8 }, duration: 0.2 },
					},
				},
			],
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: animations } );
		const position = ui.find( 'lower-button' )!.block.getWorldPosition( new Vector3() );

		ui.activate( 'modal' );
		ui.activate( 'modal' );
		expect( animations.plays.filter( play => play.animation === ui.find( 'modal' )!.descriptor.animation!.enter! ) ).toHaveLength( 1 );
		expect( ui.pointerDown( position.x, position.y ) ).toBeFalse();
		expect( lowerPresses ).toBe( 0 );

		ui.deactivate( 'modal' );
		expect( ui.pointerDown( position.x, position.y ) ).toBeFalse();
		animations.plays.at( -1 )!.options!.onComplete!();
		ui.pointerDown( position.x, position.y );
		ui.pointerUp( position.x, position.y );
		expect( lowerPresses ).toBe( 1 );

	} );

	test( 'deactivates a subtree after exit and can activate it again', async () => {

		let presses = 0;
		const animations = new AnimationSpy();
		const ui = createUI( {
			type: 'Button',
			id: 'card',
			style: { width: 120, height: 60 },
			animation: {
				enter: { from: { opacity: 0 }, to: { opacity: 1 }, duration: 0.2 },
				exit: { to: { opacity: 0 }, duration: 0.2 },
			},
			events: { press: () => presses++ },
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: animations } );
		const card = ui.find( 'card' )!;
		const position = card.block.getWorldPosition( new Vector3() );

		ui.deactivate( 'card' );
		expect( card.block.visible ).toBeTrue();
		expect( ui.pointerDown( position.x, position.y ) ).toBeFalse();
		animations.plays.at( -1 )!.options!.onComplete!();
		expect( card.block.visible ).toBeFalse();
		expect( animations.stops ).toContain( card.block );

		ui.activate( 'card' );
		expect( card.block.visible ).toBeTrue();
		expect( animations.plays.at( -1 )!.animation ).toBe( ui.descriptor.animation!.enter! );
		ui.pointerDown( position.x, position.y );
		ui.pointerUp( position.x, position.y );
		expect( presses ).toBe( 1 );

	} );

	test( 'finalizes a pending deactivate when resize interrupts its exit tween', async () => {

		const animations = new AnimationSpy();
		const ui = createUI( {
			type: 'Panel', id: 'old-screen',
			style: { width: 200, height: 120 },
			animation: { exit: { to: { y: '115%' }, duration: 0.35 } },
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: animations } );
		const screen = ui.find( 'old-screen' )!;

		ui.deactivate( 'old-screen' );
		const staleComplete = animations.plays.at( -1 )!.options!.onComplete!;
		expect( screen.block.visible ).toBeTrue();
		ui.resize( { w: 844, h: 390, s: 0.46 } );
		expect( screen.block.visible ).toBeFalse();
		staleComplete();
		expect( screen.block.visible ).toBeFalse();

	} );

	test( 'cancels a stale exit finalizer when a subtree is activated again', async () => {

		const animations = new AnimationSpy();
		const ui = createUI( {
			type: 'Panel', id: 'screen',
			style: { width: 200, height: 120 },
			animation: {
				enter: { to: { y: 0 }, duration: 0.2 },
				exit: { to: { y: '115%' }, duration: 0.35 },
			},
		} );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: { w: 390, h: 844, s: 1 }, animationDriver: animations } );

		ui.deactivate( 'screen' );
		const staleComplete = animations.plays.at( -1 )!.options!.onComplete!;
		ui.activate( 'screen' );
		staleComplete();
		expect( ui.find( 'screen' )!.block.visible ).toBeTrue();
		expect( animations.plays.at( -1 )!.animation ).toBe( ui.descriptor.animation!.enter! );

	} );

	test( 'GSAP driver maps abstract opacity, scale and percent offsets to a Block', () => {

		const block = new Block( { width: 100, height: 50, backgroundOpacity: 1 } );
		const driver = new GsapUIAnimationDriver();
		driver.apply( { block, size: { w: 100, h: 50 }, baseX: 10, baseY: 20 }, {
			opacity: 0.4,
			scale: 0.5,
			x: '25%',
			y: '100%',
		} );

		expect( block.getBackgroundOpacity() ).toBeCloseTo( 0.4 );
		expect( block.getFontOpacity() ).toBeCloseTo( 0.4 );
		expect( block.scale.x ).toBeCloseTo( 0.5 );
		expect( block.position.x ).toBeCloseTo( 35 );
		expect( block.position.y ).toBeCloseTo( 70 );
		block.clear();

	} );

	test( 'GSAP scale and rotation keep a declarative transform origin fixed', () => {

		const scaleBlock = new Block( { width: 100, height: 50 } );
		const driver = new GsapUIAnimationDriver();
		driver.apply( {
			block: scaleBlock,
			size: { w: 100, h: 50 },
			baseX: 0,
			baseY: 0,
			transformOrigin: { x: 0, y: 1 },
		}, { scale: 0.5 } );
		const scaledPivot = scaleBlock.localToWorld( new Vector3( -50, -25, 0 ) );
		expect( scaledPivot.x ).toBeCloseTo( -50 );
		expect( scaledPivot.y ).toBeCloseTo( -25 );

		const rotateBlock = new Block( { width: 100, height: 50 } );
		driver.apply( {
			block: rotateBlock,
			size: { w: 100, h: 50 },
			baseX: 0,
			baseY: 0,
			transformOrigin: { x: 0, y: 0 },
		}, { rotation: Math.PI / 2 } );
		const rotatedPivot = rotateBlock.localToWorld( new Vector3( -50, 25, 0 ) );
		expect( rotatedPivot.x ).toBeCloseTo( -50 );
		expect( rotatedPivot.y ).toBeCloseTo( 25 );
		scaleBlock.clear();
		rotateBlock.clear();

	} );

} );

describe( 'UI runtime lifecycle', () => {

	test( 'dispose detaches browser hooks, destroys the tree, is idempotent, and permits remounting', async () => {

		const createListenerTarget = () => {

			const listeners = new Map<string, Set<EventListenerOrEventListenerObject>>();
			return {
				listeners,
				addEventListener(type: string, listener: EventListenerOrEventListenerObject | null): void {

					if ( !listener ) return;
					let group = listeners.get( type );
					if ( !group ) listeners.set( type, group = new Set() );
					group.add( listener );

				},
				removeEventListener(type: string, listener: EventListenerOrEventListenerObject | null): void {

					if ( listener ) listeners.get( type )?.delete( listener );

				},
				dispatch(type: string, event: Event): void {

					for ( const listener of listeners.get( type ) ?? [] ) {

						if ( typeof listener === 'function' ) listener( event );
						else listener.handleEvent( event );

					}

				},
				count(type: string): number { return listeners.get( type )?.size ?? 0; },
			};

		};

		const canvasTarget = createListenerTarget();
		const windowTarget = createListenerTarget();
		const canvas = {
			...canvasTarget,
			getBoundingClientRect: () => ( { left: 0, top: 0, width: 390, height: 844 } ),
		};
		const fakeWindow = {
			...windowTarget,
			innerWidth: 390,
			innerHeight: 844,
		};
		let observerDisconnects = 0;
		class TestResizeObserver {

			constructor(_callback: ResizeObserverCallback) {}
			observe(_target: Element): void {}
			disconnect(): void { observerDisconnects++; }
			unobserve(_target: Element): void {}

		}

		const windowDescriptor = Object.getOwnPropertyDescriptor( globalThis, 'window' );
		const observerDescriptor = Object.getOwnPropertyDescriptor( globalThis, 'ResizeObserver' );
		Object.defineProperty( globalThis, 'window', { value: fakeWindow, configurable: true } );
		Object.defineProperty( globalThis, 'ResizeObserver', { value: TestResizeObserver, configurable: true } );

		try {

			const renderer = {
				domElement: canvas,
				clearDepth: () => undefined,
				render: () => undefined,
			} as unknown as import('three').WebGLRenderer;
			const ui = defineUI( { type: 'Panel', id: 'screen', style: { width: '100%', height: '100%' } } );

			await ui.mount( { renderer } );
			expect( ui.scene.children ).toHaveLength( 1 );
			expect( canvasTarget.count( 'pointerdown' ) ).toBe( 1 );
			expect( canvasTarget.count( 'pointerup' ) ).toBe( 1 );
			expect( canvasTarget.count( 'pointercancel' ) ).toBe( 1 );
			expect( canvasTarget.count( 'pointermove' ) ).toBe( 1 );
			expect( canvasTarget.count( 'pointerleave' ) ).toBe( 1 );
			expect( windowTarget.count( 'keydown' ) ).toBe( 1 );
			expect( windowTarget.count( 'resize' ) ).toBe( 0 );
			expect( windowTarget.count( 'orientationchange' ) ).toBe( 0 );

			let activityCount = 0;
			ui.addActivityListener( () => { activityCount++; } );
			const pointerEvent = {
				clientX: 100,
				clientY: 100,
				preventDefault: () => undefined,
				stopImmediatePropagation: () => undefined,
			} as unknown as PointerEvent;
			canvasTarget.dispatch( 'pointermove', pointerEvent );
			expect( activityCount ).toBe( 0 );
			canvasTarget.dispatch( 'pointerdown', pointerEvent );
			expect( activityCount ).toBe( 1 );

			ui.dispose();
			expect( ui.scene.children ).toHaveLength( 0 );
			expect( ui.get( 'screen' ) ).toBeUndefined();
			for ( const listeners of canvasTarget.listeners.values() ) expect( listeners.size ).toBe( 0 );
			for ( const listeners of windowTarget.listeners.values() ) expect( listeners.size ).toBe( 0 );
			expect( observerDisconnects ).toBe( 1 );

			ui.dispose();
			expect( observerDisconnects ).toBe( 1 );

			await ui.mount( { renderer } );
			expect( ui.scene.children ).toHaveLength( 1 );
			expect( canvasTarget.count( 'pointerdown' ) ).toBe( 1 );
			expect( windowTarget.count( 'keydown' ) ).toBe( 1 );
			ui.dispose();
			expect( observerDisconnects ).toBe( 2 );

		} finally {

			if ( windowDescriptor ) Object.defineProperty( globalThis, 'window', windowDescriptor );
			else Reflect.deleteProperty( globalThis, 'window' );
			if ( observerDescriptor ) Object.defineProperty( globalThis, 'ResizeObserver', observerDescriptor );
			else Reflect.deleteProperty( globalThis, 'ResizeObserver' );

		}

	} );

} );

describe( 'UI state', () => {

	test( 'creates local state and derived bindings without a public subscribe API', () => {

		const muted = state( false );
		const variant = muted.map( value => value ? 'muted' : 'unmuted' );
		const runtimeValues: string[] = [];
		const stop = watchUIBinding( variant, value => runtimeValues.push( value ) );

		expect( muted.value ).toBeFalse();
		expect( variant.value ).toBe( 'unmuted' );
		expect( muted.toggle() ).toBeTrue();
		expect( variant.value ).toBe( 'muted' );
		muted.update( value => !value );
		stop();
		muted.set( true );

		expect( runtimeValues ).toEqual( [ 'muted', 'unmuted' ] );

	} );

	test( 'updates, toggles and notifies only explicit subscribers', () => {

		const state = createUIState( { muted: false, panelVisible: true, score: 0 } );
		const muted: boolean[] = [];
		const stop = state.subscribe( 'muted', value => muted.push( value ) );

		expect( muted ).toEqual( [] );
		expect( state.toggle( 'muted' ) ).toBeTrue();
		state.set( 'muted', true );
		state.patch( { muted: false, score: 10 } );
		stop();
		state.set( 'muted', true );

		expect( muted ).toEqual( [ true, false ] );
		expect( state.get() ).toEqual( { muted: true, panelVisible: true, score: 10 } );

	} );

	test( 'runs the current value only when immediate is requested', () => {

		const state = createUIState( { visible: true } );
		const values: boolean[] = [];
		state.subscribe( 'visible', value => values.push( value ), { immediate: true } );
		expect( values ).toEqual( [ true ] );

	} );

} );
