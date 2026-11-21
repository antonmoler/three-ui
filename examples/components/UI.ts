import type { UINode } from '../../src/declarative/index.js';

export interface UIProps {
	/** Top-level components rendered inside the full-screen UI layer. */
	children: UINode[];
}

/** Full-screen transparent parent for one complete UI tree. */
export function UI({ children }: UIProps): UINode {

	return {
		type: 'Panel',
		id: 'hud',
		style: {
			width: '100%',
			height: '100%',
			opacity: 0,
		},
		children,
	};

}
