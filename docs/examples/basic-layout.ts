import type { UINode } from '@antonmoler/three-ui/declarative';
import { mountDescriptorDemo } from './runtime.js';

const layout: UINode = {
	type: 'Panel',
	style: {
		width: '100%',
		height: '100%',
		opacity: 0,
		alignItems: 'center',
		justifyContent: 'center',
	},
	children: [
		{
			type: 'Panel',
			id: 'card',
			style: {
				width: '82%',
				height: '68%',
				padding: 22,
				gap: 14,
				flexDirection: 'column',
				alignItems: 'flex-start',
				backgroundColor: '#202127',
				opacity: 0.96,
				borderRadius: 24,
			},
			animation: {
				enter: {
					from: { opacity: 0, scale: 0.84, y: '18%' },
					to: { opacity: 0.96, scale: 1, y: 0 },
					duration: 0.55,
					ease: 'back.out(1.5)',
				},
			},
			children: [
				{ type: 'Panel', style: { width: '58%', height: 54, backgroundColor: '#f69ddc', opacity: 1, borderRadius: 16 } },
				{ type: 'Panel', style: { width: '100%', height: 16, backgroundColor: '#3a3a40', opacity: 1, borderRadius: 8 } },
				{ type: 'Panel', style: { width: '74%', height: 16, backgroundColor: '#323238', opacity: 1, borderRadius: 8 } },
				{ type: 'Panel', style: { width: '100%', height: 110, backgroundColor: '#292a30', opacity: 1, borderRadius: 18 } },
			],
		},
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
