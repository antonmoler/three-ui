import { afterEach, describe, expect, test } from 'bun:test';

import { font, fontTexture } from './core-fixtures.js';
import { defineUI, type UIRuntime } from '../src/declarative/index.js';
import { registerMSDFText } from '../src/declarative/msdf/index.js';

registerMSDFText( { textBackgroundFont: { family: font as never, texture: fontTexture as never } } );

describe( 'Text background', () => {

	const mounted: UIRuntime[] = [];
	afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

	async function mount(style: Record<string, unknown>) {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ {
				type: 'Text', id: 'label', text: 'HELLO',
				style: { width: 200, height: 40, fontFamily: 'textBackgroundFont', ...style },
				// No duration: applied at once.
				animation: { fade: { to: { opacity: 0.4 }, duration: 0 }, half: { from: { opacity: 1 }, to: { opacity: 0.5 }, duration: 0 } },
			} ],
		} );
		mounted.push( ui );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		return { ui, block: ui.get( 'label' )!.block };

	}

	test( 'is not drawn without a backgroundColor: opacity, set or animated, is its letters\' alone', async () => {

		const { ui, block } = await mount( { opacity: 0.8 } );
		expect( block.getBackgroundOpacity() ).toBe( 0 );
		expect( block.getFontOpacity() ).toBeCloseTo( 0.8 );

		ui.element( 'label' ).animate( 'fade' );
		expect( block.getBackgroundOpacity() ).toBe( 0 );
		expect( block.getFontOpacity() ).toBeCloseTo( 0.4 );

	} );

	test( 'with a backgroundColor, follows opacity times backgroundOpacity', async () => {

		const { ui, block } = await mount( { backgroundColor: '#000000', backgroundOpacity: 0.5, opacity: 0.8 } );
		expect( block.getBackgroundOpacity() ).toBeCloseTo( 0.4 );

		ui.element( 'label' ).animate( 'half' );
		expect( block.getBackgroundOpacity() ).toBeCloseTo( 0.25 );
		expect( block.getFontOpacity() ).toBeCloseTo( 0.5 );

	} );

	test( 'takes its outline\'s extra room from textStrokeExpand', async () => {

		const { ui } = await mount( { textStrokeWidth: 6, textStrokeColor: '#000000', textStrokeExpand: 3 } );
		const label = ui.get( 'label' )!.block.children.find( child => ( child as { isText?: boolean } ).isText ) as unknown as { getFontOutlineExpand(): number };
		expect( label.getFontOutlineExpand() ).toBe( 3 );

	} );

} );

describe( 'Panel background', () => {

	test( 'a backgroundColor with no opacity is drawn, fully', async () => {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ { type: 'Panel', id: 'box', style: { width: 100, height: 100, backgroundColor: '#ffffff' } } ],
		} );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		expect( ui.get( 'box' )!.block.getBackgroundOpacity() ).toBe( 1 );
		ui.dispose();

	} );

} );
