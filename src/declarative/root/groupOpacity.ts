/**
 * groupOpacity: a node's own opacity uniforms times every groupOpacity from the root down to it,
 * set again before each render (after the components' own updates, which may rewrite them).
 */
import type { Object3D } from 'three';
import type { GroupPart, InternalNode } from './node.js';

/** A uniform's own value (what the component last wrote), and what a group made of it. */
const groupBases = new WeakMap<{ value: number }, { base: number; written: number }>();

/** Sets a uniform to its own value times `factor`; with `1`, back to its own value. */
export function scaleUniform(uniform: { value: number } | undefined, factor: number): void {

	if ( !uniform ) return;
	let record = groupBases.get( uniform );
	// Written since: that is its own value now.
	if ( record && uniform.value !== record.written ) record = undefined;
	const base = record?.base ?? uniform.value;
	if ( factor === 1 ) {

		uniform.value = base;
		groupBases.delete( uniform );
		return;

	}
	uniform.value = base * factor;
	groupBases.set( uniform, { base, written: uniform.value } );

}

/**
 * groupOpacity, down the tree: each node's own opacity uniforms times every groupOpacity from
 * the root to it. Run before each render (after the components' own updates, which may
 * rewrite them); costs nothing where no group is below 1.
 */
export function applyGroupOpacity(nodes: readonly InternalNode[]): void {

	const factors = new Map<InternalNode, number>();
	for ( const node of nodes ) {

		const own = ( node.block.userData.uiGroupOpacity as number | undefined ) ?? 1;
		const factor = ( node.parent ? factors.get( node.parent ) ?? 1 : 1 ) * own;
		factors.set( node, factor );
		if ( factor === 1 && !node.grouped ) continue;
		node.parts ??= groupParts( nodes, node );
		for ( const part of node.parts ) {

			scaleUniform( part.backgroundUniforms?.u_opacity, factor );
			scaleUniform( part.backgroundUniforms?.u_borderOpacity, factor );
			scaleUniform( part.textUniforms?.u_opacity, factor );

		}
		if ( node.shadow ) node.shadow.groupOpacity = factor;
		node.grouped = factor !== 1;

	}

}

/** A node's block and the components under it that belong to no other node (a Text's label). */
function groupParts(nodes: readonly InternalNode[], node: InternalNode): GroupPart[] {

	const blocks = new Set( nodes.map( other => other.block as Object3D ) );
	const parts: GroupPart[] = [];
	const visit = ( object: Object3D ): void => {

		if ( ( object as GroupPart ).backgroundUniforms || ( object as GroupPart ).textUniforms ) parts.push( object as GroupPart );
		for ( const child of object.children ) if ( !blocks.has( child ) ) visit( child );

	};
	visit( node.block );
	return parts;

}
