import { afterEach, expect, test } from 'bun:test';
import type { Color } from 'three';

import { font, fontTexture } from './core-fixtures.js';
import { defineUI, type UIRuntime } from '../src/declarative/index.js';
import { registerMSDFText } from '../src/declarative/msdf/index.js';

registerMSDFText( { spanFont: { family: font as never, texture: fontTexture as never } } );

const mounted: UIRuntime[] = [];
afterEach( () => { for ( const ui of mounted.splice( 0 ) ) ui.dispose(); } );

type Label = { isText?: boolean; content?: string; fontColor?: Color; fontSize?: number; fontOpacity?: number; inlines?: { offsetX: number }[] };

test( 'spans: runs in their own styles, laid out as one line, set and unset by setText', async () => {

	const ui = defineUI( {
		type: 'Panel', style: { width: '100%', height: '100%' },
		children: [ {
			type: 'Text', id: 'label',
			text: [ { text: 'TAP ' }, { text: 'HERE', style: { color: '#ffd93b', fontSize: 30 } } ],
			style: { width: 400, height: 80, fontFamily: 'spanFont', fontSize: 20, color: '#ffffff' },
			animation: { fade: { to: { opacity: 0.5 }, duration: 0 } },
		} ],
	} );
	mounted.push( ui );
	await ui.root.mount( ui.scene, { viewport: { w: 1000, h: 1000, s: 2 } } );
	const block = ui.get( 'label' )!.block as unknown as { children: Label[]; lines: unknown[] };
	const labels = () => block.children.filter( child => child.isText );

	expect( labels().map( label => label.content ) ).toEqual( [ 'TAP ', 'HERE' ] );
	expect( labels()[ 0 ]!.fontColor!.getHexString() ).toBe( 'ffffff' );
	expect( labels()[ 1 ]!.fontColor!.getHexString() ).toBe( 'ffd93b' );
	// Design px times the scale: the run's own size, else the Text's.
	expect( labels()[ 0 ]!.fontSize ).toBe( 40 );
	expect( labels()[ 1 ]!.fontSize ).toBe( 60 );
	// One line: the second run goes on from where the first ends.
	expect( block.lines.length ).toBe( 1 );
	expect( labels()[ 1 ]!.inlines![ 0 ]!.offsetX ).toBeGreaterThan( labels()[ 0 ]!.inlines!.at( -1 )!.offsetX );

	// A resize scales them as the Text.
	ui.root.resize( { w: 1000, h: 1000, s: 1 } );
	expect( labels()[ 1 ]!.fontSize ).toBe( 30 );

	// A fade reaches every run.
	ui.element( 'label' ).animate( 'fade' );
	expect( labels().map( label => label.fontOpacity ) ).toEqual( [ 0.5, 0.5 ] );

	// Plain again: one run, the Text's own style.
	ui.setText( 'label', 'DONE' );
	expect( labels().map( label => label.content ) ).toEqual( [ 'DONE' ] );
	expect( labels()[ 0 ]!.fontSize ).toBe( 20 );
	expect( labels()[ 0 ]!.fontColor!.getHexString() ).toBe( 'ffffff' );

	// And spans again, from code.
	ui.setText( 'label', [ { text: '3', style: { color: '#ff0000' } }, { text: ' LEFT' } ] );
	expect( labels().map( label => label.content ) ).toEqual( [ '3', ' LEFT' ] );
	expect( labels()[ 0 ]!.fontColor!.getHexString() ).toBe( 'ff0000' );

} );
