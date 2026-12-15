import type { UIShader, UINode } from '@antonmoler/three-ui/declarative';
import fireFragment from '../../examples/shaders/choice-fire.frag.glsl?raw';
import waterFragment from '../../examples/shaders/choice-water.frag.glsl?raw';
import { mountDescriptorDemo } from './runtime.js';

const custom = (name: string, fragment: string): UIShader => ( {
	type: 'custom', name, fragment,
	playback: { autoplay: true, loop: true },
} );

const shaderCard = (id: string, title: string, shader: UIShader | readonly UIShader[], color: string): UINode => ( {
	type: 'Button', id, shader,
	style: { width: '100%', height: '100%', backgroundColor: color, opacity: 1, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
	animation: { hover: { to: { scale: 1.05 }, duration: 0.15 }, leave: { to: { scale: 1 }, duration: 0.15 } },
	events: { pointerEnter: ( { target } ) => target.animate( 'hover' ), pointerLeave: ( { target } ) => target.animate( 'leave' ) },
	children: [ { type: 'Text', text: title, style: { width: '90%', height: 30, fontFamily: 'docs', fontSize: 17, fontWeight: 700, color: '#ffffff', textStrokeWidth: 1, textStrokeColor: '#000000', textAlign: 'center' } } ],
} );

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', padding: 22, opacity: 0, alignItems: 'center', justifyContent: 'center' },
	children: [ {
		type: 'Panel',
		style: { display: 'grid', gridTemplateColumns: 3, width: '94%', height: '82%', gap: 16, opacity: 0 },
		children: [
			shaderCard( 'shine-shader', 'SHINE', { type: 'shine', name: 'shine', color: '#ffffff', opacity: 0.8, width: 0.18, angle: 24, speed: 0.72 }, '#8b4f79' ),
			shaderCard( 'blink-shader', 'BLINK', { type: 'blink', name: 'blink', color: '#ffffff', opacity: 0.32, speed: 1.8 }, '#533b91' ),
			shaderCard( 'progress-x', 'PROGRESS X', { type: 'progress', name: 'progress', value: 0.68, direction: 'horizontal', color: '#62d6ff', opacity: 0.92 }, '#263149' ),
			shaderCard( 'progress-y', 'PROGRESS Y', { type: 'progress', name: 'progress', value: 0.58, direction: 'vertical', color: '#8ee6ae', opacity: 0.9 }, '#263149' ),
			shaderCard( 'fire-shader', 'CUSTOM FIRE', custom( 'fire', fireFragment ), '#381d25' ),
			shaderCard( 'water-shader', 'CUSTOM WATER', custom( 'water', waterFragment ), '#162846' ),
		],
	} ],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
