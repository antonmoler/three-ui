import type { UINode, UIRuntime } from '@antonmoler/three-ui/declarative';
import mutedImage from '../../examples/assets/images/compress/muted.webp';
import unmutedImage from '../../examples/assets/images/compress/unmuted.webp';
import { mountDescriptorDemo } from './runtime.js';

let panelVisible = true;
let muted = true;
let value = 0.42;
let updates = 0;
let score = 0;
let dimmed = false;
let warm = false;
/** The runtime, for what an event's `ui` does not do (timelines, countTo). */
let runtime: UIRuntime | undefined;

const action = (id: string, label: string, onPress: NonNullable<UINode['events']>['press']): UINode => ( {
	type: 'Button', id,
	style: { width: '100%', height: '100%', backgroundColor: '#f69ddc', opacity: 1, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
	animation: { press: { to: { scale: 0.9 }, duration: 0.07 }, release: { to: { scale: 1 }, duration: 0.1 } },
	events: { press: onPress },
	children: [ { type: 'Text', text: label, style: { width: '90%', height: 24, fontFamily: 'docs', fontSize: 13, fontWeight: 700, color: '#1b1b1f', textAlign: 'center' } } ],
} );

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', padding: 24, opacity: 0, flexDirection: 'column', alignItems: 'center', justifyContent: 'space-around' },
	children: [
		{
			type: 'Panel', id: 'runtime-card',
			style: { width: '58%', height: '48%', padding: 18, flexDirection: 'column', justifyContent: 'space-around', alignItems: 'center', backgroundColor: '#24232e', opacity: 0.96, borderRadius: 24 },
			animation: {
				enter: { from: { opacity: 0, scale: 0.72, y: '30%' }, to: { opacity: 0.96, scale: 1, y: 0 }, duration: 0.36, ease: 'back.out(1.5)' },
				exit: { to: { opacity: 0, scale: 0.8, y: '-20%' }, duration: 0.24 },
				// The whole card, its children with it (opacity alone would fade its background only).
				dim: { to: { groupOpacity: 0.3 }, duration: 0.3 },
				undim: { to: { groupOpacity: 1 }, duration: 0.3 },
				nudge: { to: { scale: 1.04 }, duration: 0.12, yoyo: true, repeat: 1 },
			},
			children: [
				{ type: 'Text', id: 'runtime-text', text: 'Runtime update #0', style: { width: '84%', height: 34, fontFamily: 'docs', fontSize: 22, fontWeight: 700, color: '#ffffff', textAlign: 'center' } },
				{
					type: 'Panel', id: 'runtime-progress',
					style: { width: '82%', height: 24, backgroundColor: '#17171e', opacity: 1, borderRadius: 12 },
					shader: { type: 'progress', name: 'fill', value, direction: 'horizontal', color: '#62d6ff', opacity: 1 },
				},
				{
					type: 'Image', id: 'runtime-image', image: mutedImage, variants: { muted: mutedImage, unmuted: unmutedImage },
					style: { width: 58, height: 58, imageFit: 'contain', opacity: 1 },
					animation: { pop: { to: { scale: 1.35 }, duration: 0.14, yoyo: true, repeat: 1 } },
				},
			],
		},
		{
			type: 'Panel',
			style: { display: 'grid', gridTemplateColumns: 4, width: '82%', height: 142, gap: 10, opacity: 0 },
			children: [
				action( 'toggle-runtime-card', 'SHOW / HIDE', ( { ui } ) => { panelVisible = !panelVisible; if ( panelVisible ) ui.show( 'runtime-card' ); else ui.hide( 'runtime-card' ); } ),
				action( 'update-runtime-text', 'SET TEXT', ( { ui } ) => { updates++; ui.setText( 'runtime-text', `Runtime update #${ updates }` ); } ),
				action( 'update-runtime-progress', 'PROGRESS', ( { ui } ) => { value = Math.random(); ui.setShaderProgress( 'runtime-progress', 'fill', value ); } ),
				action( 'update-runtime-image', 'VARIANT', ( { ui } ) => { muted = !muted; ui.setVariant( 'runtime-image', muted ? 'muted' : 'unmuted' ); } ),
				action( 'count-runtime-text', 'COUNT TO', () => {

					score += 250;
					runtime?.element( 'runtime-text' ).countTo( score, { duration: 0.7, format: v => `Score ${ Math.round( v ) }` } );

				} ),
				// Steps in turn, and some at once: the icon pops, then the card nudges while the score counts.
				action( 'play-runtime-timeline', 'TIMELINE', () => {

					score += 1000;
					runtime?.timeline()
						.animate( 'runtime-image', 'pop' )
						.together( t => t.animate( 'runtime-card', 'nudge' ).countTo( 'runtime-text', score, { format: v => `Score ${ Math.round( v ) }` } ) )
						.play();

				} ),
				action( 'fade-runtime-group', 'GROUP FADE', ( { ui } ) => { dimmed = !dimmed; ui.animate( 'runtime-card', dimmed ? 'dim' : 'undim' ); } ),
				action( 'style-runtime-card', 'SET STYLE', () => {

					warm = !warm;
					runtime?.setStyle( 'runtime-card', { backgroundColor: warm ? '#3a2430' : '#24232e', borderRadius: warm ? 8 : 24 } );

				} ),
			],
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout, ui => {

	runtime = ui;
	return () => { runtime = undefined; };

} );
