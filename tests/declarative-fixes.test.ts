import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { Scene, Texture, Vector3 } from 'three';

import {
	GsapUIAnimationDriver,
	createUI,
	defineUI,
	registerUIComponent,
	type UIAnimation,
	type UIAnimationContext,
	type UIAnimationDriver,
	type UIAnimationPlaybackOptions,
	type UINode,
	type UIParticle,
	type UIRoot,
} from '../src/declarative/index.js';
import Block from '../src/components/Block.js';

if ( typeof document === 'undefined' ) {

	const canvas = { width: 0, height: 0 };
	const context = { canvas, fillStyle: '', fillRect: () => undefined };
	Object.defineProperty( globalThis, 'document', {
		value: { createElement: () => ( { getContext: () => context } ) },
		configurable: true,
	} );

}

interface ActiveAnimation { animation: UIAnimation; options?: UIAnimationPlaybackOptions }

/**
 * Follows the driver contract like the GSAP driver does: replacing or stopping
 * a block's running animations fires their onInterrupt. Tests complete
 * animations by hand with `complete()`.
 */
class ContractDriver implements UIAnimationDriver {

	readonly active = new Map<Block, ActiveAnimation[]>();
	readonly plays: { block: Block; animation: UIAnimation }[] = [];
	stops = 0;
	rebases = 0;

	play(context: UIAnimationContext, animation: UIAnimation, options?: UIAnimationPlaybackOptions): void {

		this.interrupt( context.block );
		this.plays.push( { block: context.block, animation } );
		this.list( context.block ).push( { animation, options } );

	}
	apply(): void {}
	stop(block: Block): void {

		this.stops++;
		this.interrupt( block );

	}
	rebase(): void { this.rebases++; }

	/** Completes the running animation `animation` (or the newest one) on `block`. */
	complete(block: Block, animation?: UIAnimation): void {

		const list = this.list( block );
		const index = animation ? list.findIndex( item => item.animation === animation ) : list.length - 1;
		if ( index < 0 ) throw new Error( 'No such running animation' );
		const [ item ] = list.splice( index, 1 );
		item!.options?.onComplete?.();

	}

	running(block: Block): UIAnimation[] { return this.list( block ).map( item => item.animation ); }

	private list(block: Block): ActiveAnimation[] {

		let list = this.active.get( block );
		if ( !list ) this.active.set( block, list = [] );
		return list;

	}

	private interrupt(block: Block): void {

		const list = this.active.get( block );
		if ( !list?.length ) return;
		const killed = list.splice( 0 );
		for ( const item of killed ) item.options?.onInterrupt?.();

	}

}

/** A driver that never reports anything back (like a third-party driver without onInterrupt). */
class SilentDriver implements UIAnimationDriver {

	play(): void {}
	apply(): void {}
	stop(): void {}

}

const VIEWPORT = { w: 390, h: 844, s: 1 };
const PRESS: UIAnimation = { to: { scale: 0.9 }, duration: 0.08 };
const RELEASE: UIAnimation = { to: { scale: 1 }, duration: 0.16 };
const HAND_DOWN: UIAnimation = { to: { scale: 0.88 }, duration: 0.1 };

const mounted: UIRoot[] = [];

afterEach( () => {

	for ( const ui of mounted ) ui.destroy();
	mounted.length = 0;

} );

async function mountTree(descriptor: UINode, driver: UIAnimationDriver): Promise<UIRoot> {

	const ui = createUI( descriptor );
	mounted.push( ui );
	await ui.mount( new Scene(), { viewport: VIEWPORT, animationDriver: driver } );
	return ui;

}

function centerOf(ui: UIRoot, id: string): Vector3 {

	return ui.find( id )!.block.getWorldPosition( new Vector3() );

}

describe( 'press interactions never lock input', () => {

	test( 'another animation interrupting press feedback still completes the press', async () => {

		const driver = new ContractDriver();
		let presses = 0;
		const ui = await mountTree( {
			type: 'Button', id: 'card', style: { width: 120, height: 80 },
			animation: { press: PRESS, release: RELEASE, handDown: HAND_DOWN },
			events: { press: () => presses++ },
		}, driver );
		const card = ui.find( 'card' )!.block;
		const at = centerOf( ui, 'card' );

		ui.pointerDown( at.x, at.y );
		ui.pointerUp( at.x, at.y );
		// The tutorial hand animates the same node before the press tween finished.
		ui.animate( 'card', 'handDown' );
		expect( driver.running( card ) ).toContain( RELEASE );
		driver.complete( card, RELEASE );
		expect( presses ).toBe( 1 );

		// Input is free again.
		expect( ui.pointerDown( at.x, at.y ) ).toBeTrue();
		ui.pointerUp( at.x, at.y );
		driver.complete( card, PRESS );
		driver.complete( card, RELEASE );
		expect( presses ).toBe( 2 );

	} );

	test( 'an interrupted release still dispatches the press', async () => {

		const driver = new ContractDriver();
		let presses = 0;
		const ui = await mountTree( {
			type: 'Button', id: 'card', style: { width: 120, height: 80 },
			animation: { press: PRESS, release: RELEASE, handDown: HAND_DOWN },
			events: { press: () => presses++ },
		}, driver );
		const card = ui.find( 'card' )!.block;
		const at = centerOf( ui, 'card' );

		ui.pointerDown( at.x, at.y );
		driver.complete( card, PRESS );
		ui.pointerUp( at.x, at.y );
		ui.animate( 'card', 'handDown' );
		expect( presses ).toBe( 1 );

	} );

	test( 'resize during the press keeps the tween alive and the press completes', async () => {

		const driver = new ContractDriver();
		let presses = 0;
		const ui = await mountTree( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ {
				type: 'Button', id: 'buy', style: { position: 'absolute', width: 120, height: 80 },
				animation: { press: PRESS, release: RELEASE },
				events: { press: () => presses++ },
			} ],
		}, driver );
		const buy = ui.find( 'buy' )!.block;
		const at = centerOf( ui, 'buy' );

		ui.pointerDown( at.x, at.y );
		ui.resize( { w: 844, h: 390, s: 1 } );
		expect( driver.running( buy ) ).toEqual( [ PRESS ] );
		const moved = centerOf( ui, 'buy' );
		ui.pointerUp( moved.x, moved.y );
		driver.complete( buy, PRESS );
		driver.complete( buy, RELEASE );
		expect( presses ).toBe( 1 );

	} );

	test( 'a driver that never settles blocks input only until the press deadline', async () => {

		let presses = 0;
		const ui = await mountTree( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ {
				type: 'Button', id: 'buy', style: { position: 'absolute', width: 120, height: 80 },
				animation: { press: PRESS, release: RELEASE },
				events: { press: () => presses++ },
			} ],
		}, new SilentDriver() );
		const at = centerOf( ui, 'buy' );
		let now = 1000;
		const clock = spyOn( performance, 'now' ).mockImplementation( () => now );
		try {

			ui.pointerDown( at.x, at.y );
			ui.pointerUp( at.x, at.y );
			// Within the deadline: UI taps are held, game taps (off the UI) pass.
			expect( ui.pointerDown( at.x, at.y ) ).toBeTrue();
			expect( ui.pointerDown( 180, 400 ) ).toBeFalse();
			now += 5000;
			expect( ui.pointerDown( at.x, at.y ) ).toBeTrue();
			expect( ui.isPressing ).toBeTrue();
			expect( presses ).toBe( 0 );

		} finally {

			clock.mockRestore();

		}

	} );

	test( 'pointerCancel releases the button without a press event', async () => {

		let presses = 0;
		let ends = 0;
		const ui = await mountTree( {
			type: 'Button', id: 'buy', style: { width: 120, height: 80 },
			events: { press: () => presses++, pressEnd: () => ends++ },
		}, new ContractDriver() );
		const at = centerOf( ui, 'buy' );

		ui.pointerDown( at.x, at.y );
		expect( ui.pointerCancel() ).toBeTrue();
		expect( ui.pointerUp( at.x, at.y ) ).toBeFalse();
		expect( { presses, ends } ).toEqual( { presses: 0, ends: 1 } );

	} );

	test( 'a stale press (lost pointerup) is released before the next press', async () => {

		const released: string[] = [];
		registerPressProbe( released );
		const ui = await mountTree( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [
				{ type: 'PressProbe', id: 'a', style: { position: 'absolute', left: 0, top: 0, width: 100, height: 100 }, events: { press: () => undefined } },
				{ type: 'PressProbe', id: 'b', style: { position: 'absolute', right: 0, bottom: 0, width: 100, height: 100 }, events: { press: () => undefined } },
			],
		}, new ContractDriver() );
		const a = centerOf( ui, 'a' );
		const b = centerOf( ui, 'b' );

		ui.pointerDown( a.x, a.y );
		ui.pointerDown( b.x, b.y );
		expect( released ).toEqual( [ 'a' ] );

	} );

	test( 'deactivating the pressed subtree abandons the press silently', async () => {

		const driver = new ContractDriver();
		let presses = 0;
		const ui = await mountTree( {
			type: 'Panel', id: 'offer', style: { width: 200, height: 200 },
			children: [ {
				type: 'Button', id: 'buy', style: { width: 120, height: 80 },
				animation: { press: PRESS, release: RELEASE },
				events: { press: () => presses++ },
			} ],
		}, driver );
		const at = centerOf( ui, 'buy' );

		ui.pointerDown( at.x, at.y );
		ui.deactivate( 'offer' );
		expect( ui.isPressing ).toBeFalse();
		expect( ui.pointerUp( at.x, at.y ) ).toBeFalse();
		expect( presses ).toBe( 0 );
		ui.activate( 'offer' );
		expect( ui.pointerDown( at.x, at.y ) ).toBeTrue();

	} );

} );

function registerPressProbe(released: string[]): void {

	// Uses the onUIPress/onUIRelease hooks instead of `instanceof Button`.
	registerUIComponent( 'PressProbe', ( { descriptor } ) => {

		const block = new Block( { width: 1, height: 1, backgroundOpacity: 0 } );
		Object.assign( block, {
			onUIPress: () => undefined,
			onUIRelease: () => { released.push( descriptor.id! ); },
		} );
		return block;

	} );

}

describe( 'resize keeps animations alive', () => {

	test( 'does not stop tweens, keeps onComplete, and carries animation offsets to the new layout', async () => {

		const driver = new ContractDriver();
		let completed = 0;
		const blink: UIAnimation = { to: { opacity: 0.8 }, duration: 0.1, repeat: 3, yoyo: true };
		const ui = await mountTree( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ {
				type: 'Panel', id: 'glow', style: { position: 'absolute', right: 10, top: 10, width: 50, height: 50 },
				animation: { blink },
			} ],
		}, driver );
		const glow = ui.find( 'glow' )!.block;
		ui.animate( 'glow', 'blink', { onComplete: () => completed++ } );
		const baseX = glow.position.x;
		glow.position.x += 7; // offset applied by a running tween

		ui.resize( { w: 844, h: 390, s: 1 } );
		expect( driver.stops ).toBe( 0 );
		expect( driver.rebases ).toBeGreaterThan( 0 );
		const newBase = 844 / 2 - 10 - 25;
		expect( newBase ).not.toBeCloseTo( baseX );
		expect( glow.position.x ).toBeCloseTo( newBase + 7 );
		driver.complete( glow, blink );
		expect( completed ).toBe( 1 );

	} );

	test( 'GSAP driver rebase keeps a running tween relative to the new base', () => {

		const block = new Block( { width: 100, height: 50 } );
		const driver = new GsapUIAnimationDriver();
		const context = { block, size: { w: 100, h: 50 }, baseX: 0, baseY: 0 };
		driver.apply( context, { x: 10 } );
		expect( block.position.x ).toBeCloseTo( 10 );
		block.position.x = 200 + 10; // layout moved the base to 200, offset carried
		driver.rebase( { ...context, baseX: 200 } );
		driver.apply( { ...context, baseX: 200 }, { x: 20 } );
		expect( block.position.x ).toBeCloseTo( 220 );
		driver.dispose();
		block.clear();

	} );

} );

describe( 'GSAP driver contract', () => {

	test( 'replacing or stopping an animation fires onInterrupt, not onComplete', () => {

		const block = new Block( { width: 100, height: 50 } );
		const driver = new GsapUIAnimationDriver();
		const context = { block, size: { w: 100, h: 50 }, baseX: 0, baseY: 0 };
		const events: string[] = [];
		driver.play( context, { to: { scale: 0.9 }, duration: 10 }, {
			onComplete: () => events.push( 'first:complete' ),
			onInterrupt: () => events.push( 'first:interrupt' ),
		} );
		driver.play( context, { to: { scale: 1 }, duration: 10 }, {
			onInterrupt: () => events.push( 'second:interrupt' ),
		} );
		expect( events ).toEqual( [ 'first:interrupt' ] );
		driver.stop( block );
		expect( events ).toEqual( [ 'first:interrupt', 'second:interrupt' ] );
		driver.dispose();
		block.clear();

	} );

	test( 'opacity goes straight to the background uniform', () => {

		const block = new Block( { width: 100, height: 50, backgroundOpacity: 1 } );
		const driver = new GsapUIAnimationDriver();
		const set = spyOn( block, 'set' );
		driver.apply( { block, size: { w: 100, h: 50 }, baseX: 0, baseY: 0 }, { opacity: 0.25 } );
		expect( set ).not.toHaveBeenCalled();
		expect( block.backgroundUniforms.u_opacity.value ).toBeCloseTo( 0.25 );
		expect( block.getBackgroundOpacity() ).toBeCloseTo( 0.25 );
		expect( block.getFontOpacity() ).toBeCloseTo( 0.25 );
		set.mockRestore();
		driver.dispose();
		block.clear();

	} );

} );

describe( 'show / hide / activate consistency', () => {

	const node = (): UINode => ( {
		type: 'Panel', style: { width: '100%', height: '100%' },
		children: [ {
			type: 'Button', id: 'card', style: { position: 'absolute', width: 100, height: 100 },
			animation: {
				enter: { from: { scale: 0 }, to: { scale: 1 } },
				exit: { to: { scale: 0 } },
			},
			events: { press: ({ target }) => target.hide() },
		} ],
	} );

	test( 'element().hide() is tracked, so an interrupted exit still hides the node', async () => {

		const driver = new ContractDriver();
		const ui = await mountTree( node(), driver );
		const card = ui.find( 'card' )!.block;
		const at = centerOf( ui, 'card' );
		ui.pointerDown( at.x, at.y );
		ui.pointerUp( at.x, at.y );
		expect( card.visible ).toBeTrue();
		ui.resize( { w: 844, h: 390, s: 1 } );
		expect( card.visible ).toBeFalse();

	} );

	test( 'show() during a pending hide() wins over a later resize', async () => {

		const driver = new ContractDriver();
		const ui = await mountTree( node(), driver );
		ui.hide( 'card' );
		ui.show( 'card' );
		ui.resize( { w: 844, h: 390, s: 1 } );
		expect( ui.find( 'card' )!.block.visible ).toBeTrue();

	} );

	test( 'activate() during a hide() exit cancels it', async () => {

		const driver = new ContractDriver();
		const ui = await mountTree( node(), driver );
		const card = ui.find( 'card' )!.block;
		ui.hide( 'card' );
		ui.activate( 'card' );
		const enter = ui.find( 'card' )!.descriptor.animation!.enter!;
		expect( driver.running( card ) ).toEqual( [ enter ] );
		driver.complete( card, enter );
		expect( card.visible ).toBeTrue();

	} );

} );

describe( 'hit-testing and assets', () => {

	test( 'onPress() after mount keeps zIndex hit priority', async () => {

		const pressed: string[] = [];
		const ui = await mountTree( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [
				{ type: 'Button', id: 'top', style: { position: 'absolute', width: 100, height: 100, zIndex: 10 }, events: { press: () => pressed.push( 'top' ) } },
				{ type: 'Button', id: 'below', style: { position: 'absolute', width: 100, height: 100 } },
			],
		}, new ContractDriver() );
		ui.onPress( 'below', () => pressed.push( 'below' ) );
		const at = centerOf( ui, 'top' );
		ui.pointerDown( at.x, at.y );
		ui.pointerUp( at.x, at.y );
		expect( pressed ).toEqual( [ 'top' ] );

	} );

	test( 'a failed image URL is not cached and setImage failures are caught', async () => {

		let loads = 0;
		const good = new Texture();
		good.image = { width: 10, height: 10 };
		const loader = {
			load: (url: string, onLoad: (value: Texture) => void, _progress: unknown, onError: (error: unknown) => void) => {

				loads++;
				queueMicrotask( () => url === 'bad.png' && loads === 1 ? onError( new Error( 'offline' ) ) : onLoad( good ) );

			},
		} as unknown as import('three').TextureLoader;
		const ui = createUI( { type: 'Image', id: 'pic', style: { width: 10, height: 10 } } );
		mounted.push( ui );
		await ui.mount( new Scene(), { viewport: VIEWPORT, textureLoader: loader, animationDriver: new ContractDriver() } );
		const warn = spyOn( console, 'warn' ).mockImplementation( () => undefined );
		try {

			ui.setImage( 'pic', 'bad.png' );
			await new Promise( resolve => setTimeout( resolve, 0 ) );
			expect( warn ).toHaveBeenCalledTimes( 1 );
			ui.setImage( 'pic', 'bad.png' );
			await new Promise( resolve => setTimeout( resolve, 0 ) );
			expect( loads ).toBe( 2 );
			expect( ui.find( 'pic' )!.block.getBackgroundTexture() ).toBe( good );

		} finally {

			warn.mockRestore();

		}

	} );

	test( 'a variant swap keeps an animated opacity', async () => {

		const first = new Texture();
		first.image = { width: 10, height: 10 };
		const second = new Texture();
		second.image = { width: 10, height: 10 };
		const ui = await mountTree( { type: 'Image', id: 'pic', image: first, variants: { second }, style: { width: 10, height: 10 } }, new ContractDriver() );
		const block = ui.find( 'pic' )!.block;
		block.set( { backgroundOpacity: 0.3 } );
		ui.setVariant( 'pic', 'second' );
		expect( block.getBackgroundOpacity() ).toBeCloseTo( 0.3 );

	} );

} );

describe( 'particles', () => {

	test( 'an idle emitter skips drawing; colors are parsed only on change', async () => {

		const draws: number[] = [];
		const ui = await mountTree( {
			type: 'Particles', id: 'confetti', style: { width: 100, height: 100 },
			particles: {
				renderer: () => ( {
					object: new Block( { width: 1, height: 1 } ),
					draw: (particles: readonly UIParticle[]) => { draws.push( particles.length ); },
					dispose: () => undefined,
				} ),
			},
		}, new ContractDriver() );
		const frame = { delta: 1 / 60, time: 0, viewport: VIEWPORT };
		ui.updateComponents( frame );
		ui.updateComponents( frame );
		expect( draws ).toEqual( [] );
		ui.playEffect( 'confetti' );
		ui.updateComponents( { ...frame, delta: 0.05 } );
		ui.updateComponents( { ...frame, delta: 0.05 } );
		expect( draws.length ).toBe( 2 );
		ui.stopEffect( 'confetti', true );
		const after = draws.length;
		ui.updateComponents( frame );
		expect( draws.length ).toBe( after );

	} );

} );

describe( 'UIRuntime pointer routing', () => {

	type Listener = (event: Event) => void;

	async function mountRuntime(layout: UINode) {

		const listeners = new Map<string, Set<Listener>>();
		const captured: number[] = [];
		const canvas = {
			addEventListener: (type: string, listener: Listener) => {

				let set = listeners.get( type );
				if ( !set ) listeners.set( type, set = new Set() );
				set.add( listener );

			},
			removeEventListener: (type: string, listener: Listener) => { listeners.get( type )?.delete( listener ); },
			getBoundingClientRect: () => ( { left: 0, top: 0, width: 390, height: 844 } ),
			setPointerCapture: (id: number) => { captured.push( id ); },
		};
		const renderer = { domElement: canvas, clearDepth: () => undefined, render: () => undefined } as unknown as import('three').WebGLRenderer;
		const runtime = defineUI( layout );
		await runtime.mount( { renderer } );
		const dispatch = (type: string, init: Partial<PointerEvent>) => {

			let stopped = false;
			const event = {
				clientX: 195, clientY: 422, button: 0, pointerId: 1, pointerType: 'touch',
				preventDefault: () => undefined,
				stopImmediatePropagation: () => { stopped = true; },
				...init,
			} as unknown as PointerEvent;
			for ( const listener of listeners.get( type ) ?? [] ) listener( event );
			return stopped;

		};
		return { runtime, dispatch, captured };

	}

	const button = (events: NonNullable<UINode['events']>): UINode => ( {
		type: 'Panel', style: { width: '100%', height: '100%' },
		children: [ { type: 'Button', id: 'buy', style: { position: 'absolute', width: 120, height: 80 }, events } ],
	} );

	test( 'pointercancel never commits a press, and only the pressing pointer ends it', async () => {

		let presses = 0;
		const { runtime, dispatch, captured } = await mountRuntime( button( { press: () => presses++ } ) );
		try {

			expect( dispatch( 'pointerdown', { pointerId: 1 } ) ).toBeTrue();
			expect( captured ).toEqual( [ 1 ] );
			// A second finger neither presses nor releases the held button.
			expect( dispatch( 'pointerdown', { pointerId: 2 } ) ).toBeFalse();
			expect( dispatch( 'pointerup', { pointerId: 2 } ) ).toBeFalse();
			expect( runtime.root.isPressing ).toBeTrue();
			dispatch( 'pointercancel', { pointerId: 1 } );
			expect( presses ).toBe( 0 );
			expect( runtime.root.isPressing ).toBeFalse();

			dispatch( 'pointerdown', { pointerId: 3 } );
			dispatch( 'pointerup', { pointerId: 3 } );
			expect( presses ).toBe( 1 );

		} finally {

			runtime.dispose();

		}

	} );

	test( 'secondary mouse buttons are ignored', async () => {

		let presses = 0;
		const { runtime, dispatch } = await mountRuntime( button( { press: () => presses++ } ) );
		try {

			expect( dispatch( 'pointerdown', { pointerType: 'mouse', button: 2 } ) ).toBeFalse();
			dispatch( 'pointerup', { pointerType: 'mouse', button: 2 } );
			expect( presses ).toBe( 0 );

		} finally {

			runtime.dispose();

		}

	} );

	test( 'disabling input mid-press cancels it', async () => {

		let presses = 0;
		const { runtime, dispatch } = await mountRuntime( button( { press: () => presses++ } ) );
		try {

			dispatch( 'pointerdown', {} );
			runtime.setInputEnabled( false );
			expect( runtime.root.isPressing ).toBeFalse();
			runtime.setInputEnabled( true );
			dispatch( 'pointerup', {} );
			expect( presses ).toBe( 0 );
			dispatch( 'pointerdown', {} );
			dispatch( 'pointerup', {} );
			expect( presses ).toBe( 1 );

		} finally {

			runtime.dispose();

		}

	} );

	test( 'pointermove over the UI is never swallowed; hover still works for mouse', async () => {

		const hovered: string[] = [];
		const { runtime, dispatch } = await mountRuntime( button( {
			pointerEnter: () => hovered.push( 'enter' ),
			pointerLeave: () => hovered.push( 'leave' ),
		} ) );
		try {

			expect( dispatch( 'pointermove', { pointerType: 'touch' } ) ).toBeFalse();
			expect( hovered ).toEqual( [] );
			expect( dispatch( 'pointermove', { pointerType: 'mouse' } ) ).toBeFalse();
			expect( hovered ).toEqual( [ 'enter' ] );
			dispatch( 'pointermove', { pointerType: 'mouse', clientX: 5, clientY: 5 } );
			expect( hovered ).toEqual( [ 'enter', 'leave' ] );

		} finally {

			runtime.dispose();

		}

	} );

} );
