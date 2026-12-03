import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test';
import gsap from 'gsap';

import './core-fixtures.js';
import { defineUI, type UIRuntime } from '../src/declarative/index.js';

// gsap's clock driven by hand: each advance() is that many seconds, at once.
let now = 0;
beforeAll( () => { gsap.ticker.remove( gsap.updateRoot ); now = gsap.globalTimeline.time(); } );
afterAll( () => { gsap.ticker.add( gsap.updateRoot ); } );
function advance(seconds: number, steps = 10): void {

	for ( let i = 0; i < steps; i++ ) { now += seconds / steps; gsap.updateRoot( now ); }

}

const mounted: UIRuntime[] = [];
afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

async function mount() {

	const ui = defineUI( {
		type: 'Panel', style: { width: '100%', height: '100%' },
		children: [
			{
				type: 'Panel', id: 'button', style: { position: 'absolute', left: 600, top: 700, width: 200, height: 100 },
				animation: { pressDown: { to: { scale: 0.9 }, duration: 0.1 }, pressUp: { to: { scale: 1 }, duration: 0.1 } },
			},
			{
				type: 'Panel', id: 'hand', visible: false, style: { position: 'absolute', width: 40, height: 40 },
				animation: {
					tapDown: { to: { scale: 0.8 }, duration: 0.1 }, tapUp: { to: { scale: 1 }, duration: 0.1 },
					quick: { to: { opacity: 1 }, duration: 0.2 },
				},
			},
		],
	} );
	mounted.push( ui );
	// A canvas 1000 square: what the runtime reads its viewport from (positions in % of it).
	const canvas = { getBoundingClientRect: () => ( { left: 0, top: 0, width: 1000, height: 1000 } ), addEventListener() {}, removeEventListener() {} };
	await ui.mount( { renderer: { domElement: canvas, clearDepth() {}, render() {} } as never, designWidth: 1000, designHeight: 1000 } );
	return ui;

}

describe( 'element timelines', () => {

	test( 'together: its steps start at once, and the next waits for the longest', async () => {

		const ui = await mount();
		const log: string[] = [];
		ui.element( 'hand' ).timeline()
			// A one-second move, and a 0.2 s animation alongside it.
			.together( steps => steps.to( { x: 100, y: 100, space: 'viewport' }, { duration: 1 } ).animate( 'quick' ).call( () => log.push( 'both started' ) ) )
			.call( () => log.push( 'after' ) )
			.play();
		expect( log ).toEqual( [ 'both started' ] );
		advance( 0.5 );
		expect( log ).toEqual( [ 'both started' ] );
		advance( 0.6 );
		expect( log ).toEqual( [ 'both started', 'after' ] );

	} );

	test( 'loop: what comes before it plays once, what comes after it over and over', async () => {

		const ui = await mount();
		const log: string[] = [];
		const timeline = ui.element( 'hand' ).timeline()
			.call( () => log.push( 'intro' ) )
			.loop()
			.waitFor( 0.1 )
			.call( () => log.push( 'beat' ) )
			.play();
		advance( 0.35, 35 );
		timeline.stop();
		expect( log ).toEqual( [ 'intro', 'beat', 'beat', 'beat' ] );

	} );

	test( 'tapOn: in from below to its target, kept there, pressing it in step', async () => {

		const ui = await mount();
		const hand = ui.get( 'hand' )!.block, button = ui.get( 'button' )!.block;
		ui.element( 'hand' ).tapOn( 'button', { targetPress: [ 'pressDown', 'pressUp' ], pause: 0.2 } );
		expect( hand.visible ).toBeTrue();
		// Off the bottom of the screen at first.
		expect( hand.position.y ).toBeLessThan( button.position.y - 300 );

		advance( 0.5 );
		expect( hand.position.x ).toBeCloseTo( button.position.x );
		expect( hand.position.y ).toBeCloseTo( button.position.y );
		// Past the pause and into the press: down together.
		advance( 0.25 );
		expect( hand.scale.x ).toBeLessThan( 1 );
		expect( button.scale.x ).toBeLessThan( 1 );

		// Still on it, a frame after a relayout moves the button.
		ui.root.setStyle( 'button', { left: 100 } );
		ui.render();
		expect( hand.position.x ).toBeCloseTo( button.position.x );

	} );

} );
