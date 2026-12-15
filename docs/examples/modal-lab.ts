import type { UINode } from '@antonmoler/three-ui/declarative';
import { SelectionModal } from '../../examples/components/SelectionModal.js';
import { mountDescriptorDemo } from './runtime.js';

const layout: UINode = {
	type: 'Panel',
	style: { width: '100%', height: '100%', opacity: 0, alignItems: 'center', justifyContent: 'center' },
	children: [
		{
			type: 'Button', id: 'open-selection-modal',
			style: { width: 220, height: 66, backgroundColor: '#f69ddc', opacity: 1, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
			animation: { press: { to: { scale: 0.9 }, duration: 0.08 }, release: { to: { scale: 1 }, duration: 0.1 } },
			events: { press: ( { ui } ) => ui.activate( 'selection-modal' ) },
			children: [ { type: 'Text', text: 'OPEN MODAL', style: { width: '90%', height: 30, fontFamily: 'docs', fontSize: 17, fontWeight: 700, color: '#1b1b1f', textAlign: 'center' } } ],
		},
		SelectionModal(),
	],
};

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
