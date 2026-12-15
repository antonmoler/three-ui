import type { UIDeclarativeStyle, UINode } from '@antonmoler/three-ui/declarative';
import characterImage from '../../examples/assets/images/compress/Charracter.png';
import ctaImage from '../../examples/assets/images/compress/download_now.webp';
import logoImage from '../../examples/assets/images/compress/logo.webp';
import mutedImage from '../../examples/assets/images/compress/muted.webp';
import unmutedImage from '../../examples/assets/images/compress/unmuted.webp';
import { mountDescriptorDemo } from './runtime.js';

const card = (title: string, imageNode: UINode): UINode => ( {
	type: 'Panel',
	style: {
		width: '100%', height: '100%', padding: 9,
		flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center',
		backgroundColor: '#24232e', opacity: 0.94, borderRadius: 16,
	},
	children: [
		{ type: 'Text', text: title, style: { width: '96%', height: 23, fontFamily: 'docs', fontSize: 13, fontWeight: 600, color: '#ffffff', textAlign: 'center' } },
		imageNode,
	],
} );

const image = (source: string, style: UIDeclarativeStyle): UINode => ( { type: 'Image', image: source, style } );

let muted = true;
const variantButton: UINode = {
	type: 'Button',
	id: 'image-variant',
	image: mutedImage,
	variants: { muted: mutedImage, unmuted: unmutedImage },
	style: { width: 64, height: 64, imageFit: 'contain', opacity: 1 },
	animation: {
		press: { to: { scale: 0.82 }, duration: 0.08 },
		release: { to: { scale: 1 }, duration: 0.1 },
	},
	events: {
		press: ( { target } ) => {

			muted = !muted;
			target.setVariant( muted ? 'muted' : 'unmuted' );

		},
	},
};

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', padding: 22, opacity: 0, alignItems: 'center', justifyContent: 'center' },
	children: [ {
		type: 'Panel',
		style: { display: 'grid', gridTemplateColumns: 3, width: '94%', height: '84%', gap: 14, opacity: 0 },
		children: [
			card( 'stretch', image( characterImage, { width: '68%', height: '72%', imageFit: 'stretch', opacity: 1 } ) ),
			card( 'contain', image( characterImage, { width: '68%', height: '72%', imageFit: 'contain', opacity: 1 } ) ),
			card( 'cover', image( characterImage, { width: '68%', height: '72%', imageFit: 'cover', opacity: 1 } ) ),
			card( 'auto aspect ratio', image( logoImage, { width: '74%', imageFit: 'contain', opacity: 1 } ) ),
			card( 'opacity: 0.45', image( ctaImage, { width: '82%', imageFit: 'contain', opacity: 0.45 } ) ),
			card( 'variants / click', variantButton ),
		],
	} ],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
