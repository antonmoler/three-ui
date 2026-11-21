import Block from '../components/Block.js';
import Button from '../widgets/Button.js';
import View from '../widgets/View.js';
import { UIParticleSystem } from './ParticleSystem.js';
import type { UIComponentFactory } from './types.js';

const registry = new Map<string, UIComponentFactory>();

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
registerUIComponent( 'Particles', ( { descriptor } ) => new UIParticleSystem( descriptor.particles ) );
