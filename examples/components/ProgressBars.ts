import type { UINode } from '../../src/declarative/index.js';
import randomizeButtonImage from '../../../../src/assets/images/compress/next.webp';

/** Horizontal and vertical examples of the built-in progress shader. */
export function ProgressBars(): UINode {

	return {
		type: 'Panel',
		id: 'progress-bars',
		style: {
			position: 'absolute',
			top: '4%',
			right: '4%',
			width: '30%',
			height: '18%',
			opacity: 0,
		},
		children: [
			{
				type: 'Panel',
				id: 'horizontal-progress',
				style: {
					position: 'absolute',
					left: 0,
					top: 0,
					width: '82%',
					height: 18,
					backgroundColor: '#23314d',
					opacity: 1,
					borderRadius: 9,
				},
				shader: {
					name: 'fill',
					type: 'progress',
					value: 0.68,
					direction: 'horizontal',
					color: '#4cf27a',
				},
			},
			{
				type: 'Panel',
				id: 'vertical-progress',
				style: {
					position: 'absolute',
					right: 0,
					top: 0,
					width: 40,
					height: '100%',
					backgroundColor: '#23314d',
					opacity: 1,
					borderRadius: 9,
				},
				shader: {
					name: 'fill',
					type: 'progress',
					value: 0.54,
					direction: 'vertical',
					color: '#49b9ff',
				},
			},
			{
				type: 'Button',
				id: 'randomize-progress',
				image: randomizeButtonImage,
				style: {
					position: 'absolute',
					left: 0,
					bottom: 0,
					width: '38%',
				},
				animation: {
					press: {
						from: { scale: 1 },
						to: { scale: 0.9 },
						duration: 0.08,
					},
					release: {
						from: { scale: 0.9 },
						to: { scale: 1 },
						duration: 0.08,
						ease: 'power2.out',
					},
				},
			},
			{
				type: 'Text',
				id: 'horizontal-progress-text',
				text: '68%',
				style: {
					position: 'absolute',
					left: 0,
					top: 0,
					width: '82%',
					height: 18,
					fontFamily: 'hud',
					fontSize: 16,
					fontWeight: '700',
					color: '#ffffff',
					textAlign: 'center',
					textStrokeWidth: 1,
					textStrokeColor: '#000000',
				},
			},
			{
				type: 'Text',
				id: 'vertical-progress-text',
				text: '54%',
				style: {
					position: 'absolute',
					right: 0,
					top: 0,
					width: 40,
					height: '100%',
					fontFamily: 'hud',
					fontSize: 16,
					fontWeight: '700',
					color: '#ffffff',
					textAlign: 'center',
					textStrokeWidth: 1,
					textStrokeColor: '#000000',
				},
			},
		],
	};

}
