import type { UINode } from '@antonmoler/three-ui/declarative';
import ctaImage from '../../examples/assets/images/compress/download_now.webp';
import mutedImage from '../../examples/assets/images/compress/muted.webp';
import unmutedImage from '../../examples/assets/images/compress/unmuted.webp';
import { mountDescriptorDemo } from './runtime.js';

const text = (content: string, color = '#ffffff'): UINode => ( {
	type: 'Text', text: content,
	style: { width: '92%', height: 30, fontFamily: 'docs', fontSize: 16, fontWeight: 700, color, textAlign: 'center' },
} );

const cell = (title: string, button: UINode): UINode => ( {
	type: 'Panel',
	style: { width: '100%', height: '100%', padding: 10, flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#24232e', opacity: 0.94, borderRadius: 16 },
	children: [
		{ type: 'Text', text: title, style: { width: '96%', height: 22, fontFamily: 'docs', fontSize: 12, fontWeight: 600, color: '#aaa6b2', textAlign: 'center' } },
		button,
	],
} );

const interactive = (id: string, label: string, color: string): UINode => ( {
	type: 'Button', id,
	style: { width: '72%', height: 62, backgroundColor: color, opacity: 1, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
	animation: {
		hover: { to: { scale: 1.08 }, duration: 0.16 },
		leave: { to: { scale: 1 }, duration: 0.16 },
		press: { to: { scale: 0.9 }, duration: 0.08 },
		release: { to: { scale: 1.08 }, duration: 0.1 },
	},
	events: {
		pointerEnter: ( { target } ) => target.animate( 'hover' ),
		pointerLeave: ( { target } ) => target.animate( 'leave' ),
	},
	children: [ text( label, '#1b1b1f' ) ],
} );

let muted = true;
const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', padding: 22, opacity: 0, alignItems: 'center', justifyContent: 'center' },
	children: [ {
		type: 'Panel',
		style: { display: 'grid', gridTemplateColumns: 3, width: '94%', height: '84%', gap: 14, opacity: 0 },
		children: [
			cell( 'basic', interactive( 'basic-button', 'BUTTON', '#f69ddc' ) ),
			cell( 'hover + shine', {
				...interactive( 'shine-button', 'HOVER', '#a987ff' ),
				shader: { name: 'shine', type: 'shine', color: '#ffffff', opacity: 0.8, width: 0.18, angle: 24, speed: 2.1, playback: { autoplay: false, duration: 0.85 } },
				events: {
					pointerEnter: ( { target } ) => { target.animate( 'hover' ); target.playShader( 'shine' ); },
					pointerLeave: ( { target } ) => { target.animate( 'leave' ); target.stopShader( 'shine' ); },
				},
			} ),
			cell( 'atomic press / release', interactive( 'atomic-button', 'SPAM ME', '#62d6ff' ) ),
			cell( 'image button', {
				type: 'Button', id: 'image-button', image: ctaImage,
				style: { width: '82%', imageFit: 'contain', opacity: 1 },
				animation: { press: { to: { scale: 0.9 }, duration: 0.08 }, release: { to: { scale: 1 }, duration: 0.1 } },
			} ),
			cell( 'variant button', {
				type: 'Button', id: 'variant-button', image: mutedImage,
				variants: { muted: mutedImage, unmuted: unmutedImage },
				style: { width: 64, height: 64, imageFit: 'contain', opacity: 1 },
				events: { press: ( { target } ) => { muted = !muted; target.setVariant( muted ? 'muted' : 'unmuted' ); } },
			} ),
			cell( 'non-interactive', {
				type: 'Button', id: 'inactive-button',
				style: { width: '72%', height: 62, backgroundColor: '#77747e', opacity: 0.35, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
				children: [ text( 'DISABLED', '#d5d2d9' ) ],
			} ),
		],
	} ],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
