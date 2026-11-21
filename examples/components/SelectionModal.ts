import type { UIImage, UICustomShader, UINode } from '../../src/declarative/index.js';
import cryingImage from '../../../../src/assets/images/compress/child_cry.webp';
import homeworkImage from '../../../../src/assets/images/compress/make_homework.webp';
import schoolImage from '../../../../src/assets/images/compress/skip_school.webp';
import sportImage from '../../../../src/assets/images/compress/playing_sport.webp';
import { choiceEffects } from '../shaders/choiceEffects.js';

const choices: readonly { id: string; image: UIImage; shader: UICustomShader }[] = [
	{ id: 'choice-school', image: schoolImage, shader: choiceEffects.fire },
	{ id: 'choice-homework', image: homeworkImage, shader: choiceEffects.lightning },
	{ id: 'choice-sport', image: sportImage, shader: choiceEffects.water },
	{ id: 'choice-comfort', image: cryingImage, shader: choiceEffects.magic },
];

function ChoiceCard({ id, image, shader }: { id: string; image: UIImage; shader: UICustomShader }): UINode {
	let hovered = false;
	let focused = false;

	return {
		type: 'Button',
		id,
		image,
		shader,
		focusable: true,
		style: {
			width: '92%',
			height: '92%',
			borderRadius: 18,
		},
		animation: {
			select: {
				to: { scale: 1.09 },
				duration: 0.16,
				ease: 'power2.out',
			},
			deselect: {
				to: { scale: 1 },
				duration: 0.16,
				ease: 'power2.out',
			},
			press: {
				from: { scale: 1.09 },
				to: { scale: 0.96 },
				duration: 0.08,
			},
			confirm: {
				from: { scale: 1.09 },
				to: { scale: 1.18 },
				duration: 0.14,
				yoyo: true,
				repeat: 1,
				ease: 'power2.out',
			},
		},
		events: {
			pointerEnter: ({ target, ui }) => {

				hovered = true;
				ui.clearFocus();
				target.animate( 'select' );
				target.playShader( 'active-effect' );

			},
			pointerLeave: ({ target }) => {

				hovered = false;
				if ( focused ) return;
				target.animate( 'deselect' );
				target.stopShader( 'active-effect' );

			},
			focus: ({ target }) => {

				focused = true;
				target.animate( 'select' );
				target.playShader( 'active-effect' );

			},
			blur: ({ target }) => {

				focused = false;
				if ( hovered ) return;
				target.animate( 'deselect' );
				target.stopShader( 'active-effect' );

			},
			press: ({ target, ui }) => {

				target.animate( 'confirm', {
					onComplete: () => ui.deactivate( 'selection-modal' ),
				} );
				console.info( `Choice confirmed: ${ id }` );

			},
		},
	};

}

/** Animated 2×2 modal navigable by pointer, touch, arrows, Enter and Escape. */
export function SelectionModal(): UINode {

	return {
		type: 'Panel',
		id: 'selection-modal',
		visible: false,
		modal: true,
		style: {
			position: 'absolute',
			width: '76%',
			height: '58%',
			display: 'grid',
			gridTemplateColumns: 2,
			gap: 14,
			padding: 14,
			backgroundColor: '#17233f',
			opacity: 0.96,
			borderRadius: 26,
		},
		animation: {
			enter: {
				from: { opacity: 0, scale: 0.72, y: '25%' },
				to: { opacity: 1, scale: 1, y: 0 },
				duration: 0.34,
				ease: 'back.out(1.5)',
			},
			exit: {
				to: { opacity: 0, scale: 0.82, y: '18%' },
				duration: 0.22,
				ease: 'power2.in',
			},
		},
		events: {
			keyDown: event => {

				if ( event.key !== 'Escape' ) return;
				event.preventDefault();
				event.stopPropagation();
				event.ui.deactivate( 'selection-modal' );

			},
		},
		children: choices.map( ChoiceCard ),
	};

}
