/**
 * Per-side spacing. `padding`/`margin` set all four sides; `paddingTop`,
 * `marginLeft` and the rest override one side each.
 */

export type Side = 'Top' | 'Right' | 'Bottom' | 'Left';

export interface Edged {
	padding?: number;
	paddingTop?: number;
	paddingRight?: number;
	paddingBottom?: number;
	paddingLeft?: number;
	margin?: number;
	marginTop?: number;
	marginRight?: number;
	marginBottom?: number;
	marginLeft?: number;
}

export function paddingOf(box: Edged, side: Side): number {

	return box[ `padding${ side }` ] ?? box.padding ?? 0;

}

export function marginOf(box: Edged, side: Side): number {

	return box[ `margin${ side }` ] ?? box.margin ?? 0;

}

/** Padding across a box: left plus right for its width, top plus bottom for its height. */
export function paddingAcross(box: Edged, dimension: 'width' | 'height'): number {

	return dimension === 'width' ? paddingOf( box, 'Left' ) + paddingOf( box, 'Right' ) : paddingOf( box, 'Top' ) + paddingOf( box, 'Bottom' );

}

/** Margin across a box, the same way. */
export function marginAcross(box: Edged, dimension: 'width' | 'height'): number {

	return dimension === 'width' ? marginOf( box, 'Left' ) + marginOf( box, 'Right' ) : marginOf( box, 'Top' ) + marginOf( box, 'Bottom' );

}

/** Where the middle of a box's content sits from its own middle, y up: uneven padding moves it. */
export function contentShift(box: Edged): { x: number; y: number } {

	return {
		x: ( paddingOf( box, 'Left' ) - paddingOf( box, 'Right' ) ) / 2,
		y: ( paddingOf( box, 'Bottom' ) - paddingOf( box, 'Top' ) ) / 2,
	};

}
