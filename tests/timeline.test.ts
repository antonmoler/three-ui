import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test';
import gsap from 'gsap';

import { font, fontTexture } from './core-fixtures.js';
import { defineUI, type UIRuntime } from '../src/declarative/index.js';
import { registerMSDFText } from '../src/declarative/msdf/index.js';

registerMSDFText( { timelineFont: { family: font as never, texture: fontTexture as never } } );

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
			{ type: 'Text', id: 'score', text: '0', style: { width: 300, height: 60, fontFamily: 'timelineFont' } },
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

	test( 'a UI timeline keeps several elements in step', async () => {

		const ui = await mount();
		const log: string[] = [];
		const hand = ui.get( 'hand' )!.block, button = ui.get( 'button' )!.block;
		const timeline = ui.timeline()
			.show( 'hand' )
			// The hand's 0.1 s press and the button's: both start now; the call waits for both.
			.together( steps => steps.animate( 'hand', 'tapDown' ).animate( 'button', 'pressDown' ).to( 'hand', { x: 100, y: 100, space: 'viewport' }, { duration: 0.5 } ) )
			.call( () => log.push( 'pressed' ) )
			.play();
		expect( hand.visible ).toBeTrue();
		advance( 0.2 );
		expect( hand.scale.x ).toBeCloseTo( 0.8 );
		expect( button.scale.x ).toBeCloseTo( 0.9 );
		expect( log ).toEqual( [] );
		advance( 0.35 );
		expect( log ).toEqual( [ 'pressed' ] );
		timeline.stop();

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

	test( 'countTo runs a text up, a new text only when the number shown changes', async () => {

		const ui = await mount();
		const texts: string[] = [];
		const setText = ui.setText.bind( ui );
		ui.setText = ( id: string, text: string ) => { if ( id === 'score' ) texts.push( text ); setText( id, text ); };
		const log: string[] = [];
		ui.timeline().countTo( 'score', 10, { duration: 1, ease: 'none' } ).call( () => log.push( 'counted' ) ).play();
		advance( 0.5, 50 );
		expect( Number( texts.at( -1 ) ) ).toBe( 5 );
		expect( log ).toEqual( [] );
		advance( 0.6, 60 );
		expect( texts ).toEqual( [ '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10' ] );
		expect( log ).toEqual( [ 'counted' ] );

		// The next count goes on from there.
		ui.element( 'score' ).countTo( 12, { duration: 0.2, format: value => `${ Math.round( value ) } pts` } );
		advance( 0.3 );
		expect( texts.at( -1 ) ).toBe( '12 pts' );
		expect( texts ).toContain( '11 pts' );

	} );

} );
