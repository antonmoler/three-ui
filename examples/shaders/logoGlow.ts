import type { UICustomShader } from '../../src/declarative/index.js';
import fragment from './logo-glow.frag.glsl?raw';

/** Example of a reusable project-owned shader, separate from the UI component. */
export const logoGlow: UICustomShader = {
	type: 'custom',
	uniforms: {
		u_glowStrength: 0.12,
	},
	fragment,
};
