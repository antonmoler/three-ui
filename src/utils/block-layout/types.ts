import type { Edged } from './Edges';

/**
 * Minimal structural types for what the pure block-layout functions
 * (ContentDirection/JustifyContent/AlignItems) actually read and write on a
 * BoxComponent — not the full BoxComponent/MeshUIComponent class shape.
 * Kept separate to avoid a circular import between the layout utils and the
 * component classes that mix them in.
 */

export type SizeMethod = 'getWidth' | 'getHeight';

export interface LayoutChildBox extends Edged {
	id: number;
	getWidth(): number;
	getHeight(): number;
}

export interface LayoutContainerBox extends Edged {
	childrenBoxes: LayoutChildBox[];
	/** Keyed by child.id — populated by ContentDirection, read/adjusted by JustifyContent/AlignItems. */
	childrenPos: Record<number, { x: number; y: number }>;
	getWidth(): number;
	getHeight(): number;
	getInnerWidth(): number;
	getInnerHeight(): number;
	getJustifyContent(): string;
	getAlignItems(): string;
	getChildrenSideSum(side: 'width' | 'height'): number;
	/** Space between consecutive children along the main axis. */
	getGap(): number;
}
