import type { UINode } from '../../src/declarative/index.js';
import buttonImage from '../../../../src/assets/images/compress/download_now.webp';
import panelImage from '../../../../src/assets/images/compress/pupup_progress.webp';

/** One complete CTA component: animated plaque plus its Play Now button. */
export function DownloadPanel(): UINode {

	return {
		type: 'Panel',
		id: 'download-panel',
		image: panelImage,
		style: {
			position: 'absolute',
			width: '76%',
			minWidth: 280,
			maxWidth: 620,
			bottom: '20%',
			flexDirection: 'column-reverse',
			alignItems: 'center',
		},
		animation: {
			enter: {
				from: { opacity: 0, y: '120%' },
				to: { opacity: 1, y: 0 },
				duration: 0.45,
				ease: 'back.out(1.5)',
			},
			exit: {
				to: { opacity: 0, y: '120%' },
				duration: 0.3,
				ease: 'power2.in',
			},
		},
		children: [
			{
				type: 'Button',
				id: 'download-button',
				image: buttonImage,
				shader: [
					{
						type: 'shine',
						color: '#ffffff',
						opacity: 0.72,
						width: 0.18,
						angle: 24,
						speed: 0.62,
					},
					{
						type: 'blink',
						color: '#ffffff',
						opacity: 0.22,
						speed: 1.15,
					},
				],
				style: { width: '68%', margin: '8%' },
				animation: {
					enter: {
						from: { scale: 0 },
						to: { scale: 1 },
						duration: 0.4,
						delay: 0.12,
						ease: 'back.out(1.7)',
					},
					press: {
						from: { scale: 1 },
						to: { scale: 0.92 },
						duration: 0.08,
					},
					click: {
						from: { scale: 1 },
						to: { scale: 1.12 },
						duration: 0.15,
						yoyo: true,
						repeat: 1,
					},
				},
			},
		],
	};

}
