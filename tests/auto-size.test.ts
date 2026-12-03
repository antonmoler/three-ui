import { afterEach, describe, expect, test } from 'bun:test';

import { font, fontTexture } from './core-fixtures.js';
import { defineUI, type UINode, type UIRuntime } from '../src/declarative/index.js';
import { registerMSDFText } from '../src/declarative/msdf/index.js';

registerMSDFText( { autoSizeFont: { family: font as never, texture: fontTexture as never } } );

describe( 'sizes from content', () => {

	const mounted: UIRuntime[] = [];
	afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

	async function mount(...children: UINode[]) {

		const ui = defineUI( { type: 'Panel', style: { width: '100%', height: '100%' }, children } );
		mounted.push( ui );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		return ui;

	}

	const text = (id: string, content: string, style: Record<string, unknown> = {}): UINode => ( {
		type: 'Text', id, text: content, style: { fontFamily: 'autoSizeFont', fontSize: 42, ...style },
	} );
	/** Its lines' own size, as the core lays them out. */
	const lines = (ui: UIRuntime, id: string, maxWidth?: number) => ui.get( id )!.block.measureInlines( maxWidth );

	test( 'a Text with no size takes its line\'s, plus its padding', async () => {

		const ui = await mount( text( 'word', 'HELLO', { padding: 6 } ) );
		const own = lines( ui, 'word' );
		expect( own.width ).toBeGreaterThan( 100 );
		expect( ui.get( 'word' )!.size.w ).toBeCloseTo( own.width + 12 );
		expect( ui.get( 'word' )!.size.h ).toBeCloseTo( own.height + 12 );
		expect( ui.get( 'word' )!.block.getWidth() ).toBeCloseTo( own.width + 12 );

	} );

	test( 'wraps at its maxWidth (or its width), growing down', async () => {

		const ui = await mount( text( 'one', 'HELLO' ), text( 'two', 'HELLO HELLO', { maxWidth: 200 } ), text( 'fixed', 'HELLO HELLO', { width: 200 } ) );
		const line = ui.get( 'one' )!.size;
		expect( ui.get( 'two' )!.size.w ).toBe( 200 );
		expect( ui.get( 'two' )!.size.h ).toBeGreaterThan( line.h * 1.9 );
		expect( ui.get( 'fixed' )!.size.h ).toBeCloseTo( ui.get( 'two' )!.size.h );

	} );

	test( 'follows its font size', async () => {

		const ui = await mount( text( 'word', 'HELLO' ) );
		const before = ui.get( 'word' )!.size.w;
		ui.root.setStyle( 'word', { fontSize: 84 } );
		expect( ui.get( 'word' )!.size.w ).toBeCloseTo( before * 2, 0 );

	} );

	test( 'a Panel with no size wraps its flow children: end to end, with gaps, margins and padding', async () => {

		const ui = await mount( {
			type: 'Panel', id: 'row', style: { flexDirection: 'row', gap: 10, padding: 5 },
			children: [
				{ type: 'Panel', style: { width: 100, height: 40, marginLeft: 7 } },
				{ type: 'Panel', style: { width: 60, height: 80 } },
				{ type: 'Panel', style: { position: 'absolute', width: 500, height: 500 } },
			],
		} );
		expect( ui.get( 'row' )!.size ).toEqual( { w: 187, h: 90 } );

	} );

	test( 'nests: a column of labels as wide as its widest', async () => {

		const ui = await mount( {
			type: 'Panel', id: 'column', style: { padding: 10 },
			children: [ text( 'short', 'HI' ), text( 'long', 'HELLO THERE' ) ],
		} );
		const column = ui.get( 'column' )!.size;
		expect( column.w ).toBeCloseTo( ui.get( 'long' )!.size.w + 20 );
		expect( column.h ).toBeCloseTo( ui.get( 'short' )!.size.h + ui.get( 'long' )!.size.h + 20 );

	} );

	test( 'an empty Panel with no size is 1 by 1, as before', async () => {

		const ui = await mount( { type: 'Panel', id: 'empty' } );
		expect( ui.get( 'empty' )!.size ).toEqual( { w: 1, h: 1 } );

	} );

} );

describe( 'alignItems: stretch', () => {

	const mounted: UIRuntime[] = [];
	afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

	test( 'fills the content box across, less its margins; a size of its own wins', async () => {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ {
				type: 'Panel', style: { width: 300, height: 200, padding: 10, alignItems: 'stretch', justifyContent: 'flex-start' },
				children: [
					{ type: 'Panel', id: 'fill', style: { height: 40, marginLeft: 20 } },
					{ type: 'Panel', id: 'own', style: { width: 100, height: 40 } },
				],
			} ],
		} );
		mounted.push( ui );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		const fill = ui.get( 'fill' )!, own = ui.get( 'own' )!;
		expect( fill.size.w ).toBe( 260 );
		expect( fill.block.getWidth() ).toBe( 260 );
		// From the content box's left (-140), past its margin: 20 + 130.
		expect( fill.block.position.x ).toBeCloseTo( 10 );
		expect( own.size.w ).toBe( 100 );
		expect( own.block.getWidth() ).toBe( 100 );

	} );

	test( 'stretches a row\'s children down its height, and a grown one too', async () => {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ {
				type: 'Panel', style: { flexDirection: 'row', width: 300, height: 120, alignItems: 'stretch' },
				children: [
					{ type: 'Panel', id: 'side', style: { width: 50 } },
					{ type: 'Panel', id: 'fill', style: { flexGrow: 1 } },
				],
			} ],
		} );
		mounted.push( ui );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		expect( ui.get( 'side' )!.size ).toEqual( { w: 50, h: 120 } );
		expect( ui.get( 'fill' )!.size.h ).toBe( 120 );
		expect( ui.get( 'fill' )!.size.w ).toBeCloseTo( 250 );

	} );

} );
