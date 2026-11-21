import type { UICustomShader } from '../../src/declarative/index.js';
import fireFragment from './choice-fire.frag.glsl?raw';
import lightningFragment from './choice-lightning.frag.glsl?raw';
import magicFragment from './choice-magic.frag.glsl?raw';
import waterFragment from './choice-water.frag.glsl?raw';

function activeEffect(fragment: string): UICustomShader {

	return {
		name: 'active-effect',
		type: 'custom',
		fragment,
		playback: {
			autoplay: false,
			loop: true,
		},
	};

}

/** Four project-owned effects used by the active cards in the selection grid. */
export const choiceEffects = {
	fire: activeEffect( fireFragment ),
	lightning: activeEffect( lightningFragment ),
	water: activeEffect( waterFragment ),
	magic: activeEffect( magicFragment ),
} as const satisfies Record<string, UICustomShader>;
