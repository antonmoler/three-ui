import { describe, expect, test } from 'bun:test';

import { dump, textBlock } from './core-fixtures.js';
import Block from '../src/components/Block.js';
import InlineBlock from '../src/components/InlineBlock.js';
import Text from '../src/text/msdf/Text.js';
import UpdateManager from '../src/components/core/UpdateManager.js';

/**
 * Layout/text output snapshots, recorded from the pre-optimisation code.
 * Any change here is a visible layout change: review it, don't just update.
 */

const PARAGRAPH = 'Hello World, this is a wrapping test-case. To be AVOWED, yes!';

function paragraph(textAlign: string, whiteSpace = 'normal', content = PARAGRAPH): Block {

	const block = named( `p-${ textAlign }-${ whiteSpace }`, textBlock( { width: 300, height: 160, padding: 10, textAlign, whiteSpace, fontSize: 20, interLine: 2 } ) );
	block.add( named( 't', new Text( { content } ) ) );
	return block;

}

function rowTree(): Block {

	const root = named( 'root', textBlock( { width: 600, height: 300, padding: 12, contentDirection: 'row', justifyContent: 'space-between', alignItems: 'start', fontSize: 16 } ) );
	const a = named( 'a', new Block( { width: 120, height: 80, margin: 6 } ) );
	const b = named( 'b', new Block( { width: 160, height: 120, margin: 4, justifyContent: 'end', textAlign: 'right' } ) );
	const c = named( 'c', new Block( { width: 90, height: 200, contentDirection: 'column', justifyContent: 'space-evenly', alignItems: 'end', padding: 5 } ) );
	b.add( named( 'bt', new Text( { content: 'Score 1234' } ) ) );
	const c1 = named( 'c1', new Block( { width: 40, height: 30 } ) );
	const c2 = named( 'c2', new Block( { width: 60, height: 50, margin: 3 } ) );
	c.add( c1, c2 );
	root.add( a, b, c );
	return root;

}

function flowTree(): Block {

	const root = named( 'flow', textBlock( { width: 400, height: 200, padding: 8, fontSize: 18, textAlign: 'left', whiteSpace: 'pre-line', letterSpacing: 0.05, justifyContent: 'center' } ) );
	root.add(
		named( 'f1', new Text( { content: 'AV To ' } ) ),
		named( 'f2', new Text( { content: 'big words\nnext line', fontSize: 26 } ) ),
		named( 'ib', new InlineBlock( { width: 40, height: 30 } ) ),
		named( 'f3', new Text( { content: ' tail, end.' } ) ),
	);
	return root;

}

function columnStretch(): Block {

	const root = named( 'col', textBlock( { width: 200, height: 400, contentDirection: 'column-reverse', alignItems: 'stretch', justifyContent: 'center', padding: 10 } ) );
	const x = named( 'x', new Block( { height: 60, fontSize: 14 } ) );
	x.add( named( 'xt', new Text( { content: 'stretched label' } ) ) );
	const y = named( 'y', new Block( { width: 50, height: 70, margin: 5 } ) );
	root.add( x, y );
	return root;

}

function named<T extends { name: string }>(name: string, object: T): T {

	object.name = name;
	return object;

}

function run(block: Block): unknown {

	UpdateManager.update();
	return dump( block );

}

describe( 'layout snapshots (pre-refactor behaviour)', () => {

	for ( const align of [ 'left', 'center', 'right', 'justify', 'justify-left', 'justify-right', 'justify-center' ] ) {

		test( `paragraph textAlign=${ align }`, () => {

			expect( run( paragraph( align ) ) ).toMatchSnapshot();

		} );

	}

	for ( const ws of [ 'pre-line', 'pre', 'pre-wrap', 'nowrap' ] ) {

		test( `paragraph whiteSpace=${ ws }`, () => {

			expect( run( paragraph( 'left', ws, 'Line  one\nline two   spaced words here' ) ) ).toMatchSnapshot();

		} );

	}

	test( 'row tree', () => {

		expect( run( rowTree() ) ).toMatchSnapshot();

	} );

	test( 'inline flow with kerning, letterSpacing, InlineBlock', () => {

		expect( run( flowTree() ) ).toMatchSnapshot();

	} );

	test( 'column-reverse stretch', () => {

		expect( run( columnStretch() ) ).toMatchSnapshot();

	} );

} );

/**
 * Incremental updates must give exactly what a fresh build with the final
 * parameters gives — guards partial relayout.
 */
describe( 'incremental relayout equals fresh build', () => {

	function find(root: Block, name: string): Block & Text {

		return root.getObjectByName( name ) as unknown as Block & Text;

	}

	const cases: [ string, () => Block, (root: Block) => void ][] = [
		[ 'text content change', rowTree, root => find( root, 'bt' ).set( { content: 'Score 99999 points' } ) ],
		[ 'sibling width change', rowTree, root => find( root, 'a' ).set( { width: 200 } ) ],
		[ 'parent padding change', rowTree, root => find( root, 'root' ).set( { padding: 30 } ) ],
		[ 'nested child height change', rowTree, root => find( root, 'c1' ).set( { height: 90 } ) ],
		[ 'inherited font size change', rowTree, root => find( root, 'root' ).set( { fontSize: 22 } ) ],
		[ 'alignment change', rowTree, root => find( root, 'root' ).set( { alignItems: 'end', justifyContent: 'center' } ) ],
		[ 'flow text change', flowTree, root => find( root, 'f2' ).set( { content: 'other\nwords here' } ) ],
		[ 'flow width change', flowTree, root => find( root, 'flow' ).set( { width: 250 } ) ],
		[ 'stretch parent width', columnStretch, root => find( root, 'col' ).set( { width: 260 } ) ],
		[ 'stretch child text', columnStretch, root => find( root, 'xt' ).set( { content: 'another stretched label that wraps' } ) ],
	];

	for ( const [ name, build, mutate ] of cases ) {

		test( name, () => {

			const incremental = build();
			UpdateManager.update();
			mutate( incremental );
			UpdateManager.update();

			const fresh = build();
			mutate( fresh );
			UpdateManager.update();

			expect( dump( incremental ) ).toEqual( dump( fresh ) );

		} );

	}

} );
