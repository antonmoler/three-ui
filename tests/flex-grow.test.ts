import { afterEach, describe, expect, test } from 'bun:test';

import { defineUI, type UIRuntime } from '../src/declarative/index.js';

if ( typeof document === 'undefined' ) {

	const canvas = { width: 0, height: 0 };
	const context = { canvas, fillStyle: '', fillRect: () => undefined };
	Object.defineProperty( globalThis, 'document', {
		value: { createElement: () => ( { getContext: () => context } ) },
		configurable: true,
	} );

}

describe( 'flexGrow', () => {

	const mounted: UIRuntime[] = [];
	afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

	async function mount(row: Record<string, unknown>, children: Record<string, unknown>[]) {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ { type: 'Panel', id: 'row', style: { flexDirection: 'row', width: 500, height: 100, ...row }, children: children as never } ],
		} );
		mounted.push( ui );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		return ( id: string ) => ui.get( id )!;

	}

	test( 'shares the spare room by weight, on top of each one\'s own size', async () => {

		const get = await mount( {}, [
			{ type: 'Panel', id: 'fixed', style: { width: 100, height: 50 } },
			{ type: 'Panel', id: 'one', style: { width: 50, height: 50, flexGrow: 1 } },
			{ type: 'Panel', id: 'three', style: { width: 50, height: 50, flexGrow: 3 } },
		] );
		// 500 - 200 = 300 spare: 75 and 225.
		expect( get( 'fixed' ).size.w ).toBe( 100 );
		expect( get( 'one' ).size.w ).toBeCloseTo( 125 );
		expect( get( 'three' ).size.w ).toBeCloseTo( 275 );
		expect( get( 'one' ).block.getWidth() ).toBeCloseTo( 125 );

	} );

	test( 'leaves out padding, gaps, margins and absolute children', async () => {

		const get = await mount( { padding: 20, gap: 10 }, [
			{ type: 'Panel', id: 'fixed', style: { width: 100, height: 50, marginLeft: 30 } },
			{ type: 'Panel', id: 'badge', style: { position: 'absolute', width: 300, height: 50 } },
			{ type: 'Panel', id: 'fill', style: { height: 50, flexGrow: 1 } },
		] );
		// 500 - 40 padding - 10 gap - 130 fixed - 1 (fill's own) = 319, plus its 1.
		expect( get( 'fill' ).size.w ).toBeCloseTo( 320 );

	} );

	test( 'grows a column down its height, and follows a setStyle', async () => {

		const ui = defineUI( {
			type: 'Panel', style: { width: '100%', height: '100%' },
			children: [ { type: 'Panel', style: { width: 100, height: 400 }, children: [
				{ type: 'Panel', id: 'head', style: { width: 100, height: 100 } },
				{ type: 'Panel', id: 'body', style: { width: 100, height: 0, flexGrow: 1 } },
			] } ],
		} );
		mounted.push( ui );
		await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } } );
		expect( ui.get( 'body' )!.size.h ).toBeCloseTo( 300 );
		ui.root.setStyle( 'head', { height: 150 } );
		expect( ui.get( 'body' )!.size.h ).toBeCloseTo( 250 );

	} );

	test( 'does not shrink when there is no room', async () => {

		const get = await mount( {}, [
			{ type: 'Panel', style: { width: 520, height: 50 } },
			{ type: 'Panel', id: 'fill', style: { width: 40, height: 50, flexGrow: 1 } },
		] );
		expect( get( 'fill' ).size.w ).toBe( 40 );

	} );

} );
