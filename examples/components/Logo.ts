import type { UINode } from '../../src/declarative/index.js';
import logoImage from '../../../../src/assets/images/compress/logo.webp';
import { logoGlow } from '../shaders/logoGlow.js';

/** Top-left image logo. */
export function Logo(): UINode {

	return {
		type: 'Image',
		id: 'logo',
		image: logoImage,
		// shader: logoGlow,
		style: {
			position: 'absolute',
			left: '20px',
			top: '20px',
			width: '30%',
		},
	};

}
