import Block from '../components/Block.js';
import Button from '../widgets/Button.js';
import View from '../widgets/View.js';
import type { UIComponentFactory, UINode } from './types.js';

const registry = new Map<string, UIComponentFactory>();

/**
 * Built-in types that are not bundled eagerly. Projects can register them up
 * front (e.g. `registerParticles()`); otherwise mount() loads them on demand
 * when the layout declares one.
 */
const lazyComponents: Record<string, () => Promise<void>> = {
	Particles: () => import( './ParticleSystem.js' ).then( module => { module.registerParticles(); } ),
};

/** Loads lazily bundled built-in types used by a layout. Returns `undefined` when nothing is missing. */
export function loadUIComponents(descriptor: UINode): Promise<void> | undefined {

	const missing = new Set<string>();
	const visit = (node: UINode): void => {

		if ( !registry.has( node.type ) && lazyComponents[ node.type ] ) missing.add( node.type );
		for ( const child of node.children ?? [] ) visit( child );

	};
	visit( descriptor );
	if ( missing.size === 0 ) return undefined;
	return Promise.all( [ ...missing ].map( type => lazyComponents[ type ]!() ) ).then( () => undefined );

}

/** Registers the Block factory used by a custom declarative node `type`. */
export function registerUIComponent(type: string, factory: UIComponentFactory): void {

	if ( !type ) throw new TypeError( 'UI component type cannot be empty' );
	registry.set( type, factory );

}

/** Returns a registered component factory or throws for an unknown type. */
export function getUIComponentFactory(type: string): UIComponentFactory {

	const factory = registry.get( type );
	if ( !factory ) throw new Error( `Unknown declarative UI component: ${ type }` );
	return factory;

}

registerUIComponent( 'Panel', () => new View( { width: 1, height: 1, backgroundOpacity: 0 } ) );
registerUIComponent( 'Image', () => new Block( { width: 1, height: 1, backgroundOpacity: 0 } ) );
registerUIComponent( 'Button', () => new Button( { width: 1, height: 1, backgroundOpacity: 0 } ) );
