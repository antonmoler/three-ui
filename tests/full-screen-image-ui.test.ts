import { describe, expect, test } from 'bun:test';
import { Scene, Texture } from 'three';

import {
	FullScreenImageUI,
	computeFullScreenImageUILayout,
	type FullScreenImageAssets,
	type TweenEngine,
	type Viewport,
} from '../examples/full-screen-image-ui.js';

// Block creates a 1x1 fallback CanvasTexture. Bun has no DOM, so provide only
// the canvas surface that this library initialization actually touches.
if ( typeof document === 'undefined' ) {

	const canvas = { width: 0, height: 0 };
	const context = {
		canvas,
		fillStyle: '',
		fillRect: () => undefined,
	};
	Object.defineProperty( globalThis, 'document', {
		value: { createElement: () => ( { getContext: () => context } ) },
		configurable: true,
	} );

}

const aspects = { logo: 3, muteOn: 1, plaque: 1.4, button: 2.74 };

function expectInsideScreen(rect: { x: number; y: number; w: number; h: number }, vp: Viewport): void {

	expect( rect.x - rect.w / 2 ).toBeGreaterThanOrEqual( -vp.w / 2 );
	expect( rect.x + rect.w / 2 ).toBeLessThanOrEqual( vp.w / 2 );
	expect( rect.y - rect.h / 2 ).toBeGreaterThanOrEqual( -vp.h / 2 );
	expect( rect.y + rect.h / 2 ).toBeLessThanOrEqual( vp.h / 2 );

}

describe( 'full-screen image UI layout', () => {

	for ( const [ name, vp ] of Object.entries( {
		portrait: { w: 390, h: 844, s: 1 },
		landscape: { w: 844, h: 390, s: 1 },
		tablet: { w: 768, h: 1024, s: 1.5 },
	} ) ) {

		test( `${ name }: keeps fixed HUD controls on screen`, () => {

			const layout = computeFullScreenImageUILayout( vp, aspects );
			expectInsideScreen( layout.logo, vp );
			expectInsideScreen( layout.mute, vp );
			expect( layout.logo.w / layout.logo.h ).toBeCloseTo( aspects.logo );
			expect( layout.button.w / layout.button.h ).toBeCloseTo( aspects.button );

		} );

		test( `${ name }: anchors the plaque centre at 20% from the bottom`, () => {

			const layout = computeFullScreenImageUILayout( vp, aspects );
			expect( layout.panelShownY ).toBeCloseTo( -vp.h / 2 + vp.h * 0.2 );
			expectInsideScreen( { ...layout.plaque, y: layout.panelShownY }, vp );
			expect( layout.panelHiddenY + layout.plaque.h / 2 ).toBeLessThan( -vp.h / 2 );

		} );

	}

	test( 'rejects an invalid viewport instead of producing NaN layout', () => {

		expect( () => computeFullScreenImageUILayout( { w: 0, h: 844, s: 1 }, aspects ) ).toThrow( RangeError );

	} );

} );

class TweenSpy implements TweenEngine {

	from?: Record<string, unknown>;
	toVars?: Record<string, unknown>;
	killed?: object;

	killTweensOf(target: object): void { this.killed = target; }
	fromTo(_target: object, from: Record<string, unknown>, to: Record<string, unknown>): void {

		this.from = from;
		this.toVars = to;

	}
	to(_target: object, to: Record<string, unknown>): void { this.toVars = to; }

}

function assets(): FullScreenImageAssets {

	return {
		logo: { texture: new Texture(), aspect: 3 },
		muteOn: { texture: new Texture(), aspect: 1 },
		muteOff: { texture: new Texture(), aspect: 1 },
		plaque: { texture: new Texture(), aspect: 1.4 },
		button: { texture: new Texture(), aspect: 2.74 },
	};

}

describe( 'full-screen image UI behavior', () => {

	test( 'GSAP adapter animates the panel from below the screen to its shown position', () => {

		const tween = new TweenSpy();
		const ui = new FullScreenImageUI( new Scene(), assets(), { w: 390, h: 844, s: 1 }, tween );
		ui.showPanel();

		expect( ui.panel.visible ).toBeTrue();
		expect( tween.killed ).toBe( ui.panel.position );
		expect( tween.from?.y ).toBe( ui.currentLayout.panelHiddenY );
		expect( tween.toVars?.y ).toBe( ui.currentLayout.panelShownY );
		expect( tween.toVars?.ease ).toBe( 'back.out(1.5)' );

	} );

	test( 'resize preserves the shown state and recomputes the 20% anchor', () => {

		const ui = new FullScreenImageUI( new Scene(), assets(), { w: 390, h: 844, s: 1 }, new TweenSpy() );
		ui.showPanel();
		ui.layout( { w: 844, h: 390, s: 1 } );

		expect( ui.panel.position.y ).toBeCloseTo( -390 / 2 + 390 * 0.2 );

	} );

	test( 'mute and CTA hit areas follow their image blocks', () => {

		const ui = new FullScreenImageUI( new Scene(), assets(), { w: 390, h: 844, s: 1 }, new TweenSpy() );
		const mute = ui.currentLayout.mute;
		expect( ui.hitMute( mute.x, mute.y ) ).toBeTrue();
		expect( ui.hitButton( 0, 0 ) ).toBeFalse();

		ui.showPanel();
		ui.panel.position.y = ui.currentLayout.panelShownY;
		const button = ui.currentLayout.button;
		expect( ui.hitButton( button.x, button.y + ui.panel.position.y ) ).toBeTrue();

	} );

} );
