import { LinearFilter, type Texture, type TextureLoader } from 'three';
import type Block from '../components/Block.js';

/**
 * IMPORTANT — textures fed into a Block's `backgroundTexture` must NOT have
 * `colorSpace = SRGBColorSpace` set (leave it at the Texture default), unlike
 * a Sprite/StandardMaterial. This library's background/text fragment shaders
 * sample the texture and write `gl_FragColor` with no output color-space
 * conversion at all — no `<colorspace_fragment>` chunk. With `colorSpace =
 * SRGBColorSpace` set, the GPU sampler auto-decodes the texture sRGB → linear
 * on read, but nothing re-encodes it linear → sRGB on write, so the final
 * pixels come out visibly darker/lower-contrast than intended. Leaving
 * `colorSpace` at its default (no decode) means the untouched sRGB bytes pass
 * straight through the shader, which is what actually reproduces a normal
 * sRGB image. Applies to plain image loads and `CanvasTexture`s alike.
 */

/**
 * Load `url` via `texLoader` and apply it as `block`'s untinted, un-cropped
 * `backgroundTexture` once ready (opacity 1, `backgroundSize: 'stretch'` —
 * see the colorSpace note above for why `texture.colorSpace` is never set
 * here). `onLoaded(aspect)` fires with the image's width/height aspect ratio
 * so the caller can size the block and re-layout.
 */
export function loadBlockTexture(
	texLoader: TextureLoader,
	url: string,
	block: Block,
	onLoaded?: (aspect: number) => void,
): void {
	texLoader.load( url, tex => {

		tex.minFilter = LinearFilter;
		block.set( { backgroundTexture: tex, backgroundOpacity: 1, backgroundSize: 'stretch' } );
		const aspect = tex.image.width / tex.image.height;
		// Stashed here so callers that just need it later (in a layout pass,
		// read via `blockAspect()`) don't need their own dedicated field —
		// `onLoaded` is only for callers that need the value immediately.
		block.userData.aspect = aspect;
		onLoaded?.( aspect );

	} );
}

/**
 * Read the aspect ratio `loadBlockTexture` stashed on `block`, or `fallback`
 * before the texture has loaded. Pairs with `loadBlockTexture(..., () =>
 * this.layout())` — no dedicated aspect field needed at the call site.
 */
export function blockAspect(block: Block, fallback = 1): number {

	return ( block.userData.aspect as number | undefined ) ?? fallback;

}

/**
 * This library only refreshes a Block's shader uniforms when a change goes
 * through `.set()` — a direct `block.backgroundOpacity = x` assignment (the
 * old Sprite/gsap idiom for `.material.opacity`) is silently ignored. This
 * returns a plain `{ value }` object whose setter routes through `.set()`, so
 * an existing gsap opacity tween ports with a one-line target swap:
 *   gsap.to(sprite.material, { opacity: 0 })  →  gsap.to(opacityHandle(block), { value: 0 })
 */
export function opacityHandle(block: Block, initial = 1): { value: number } {

	let current = initial;
	return {
		get value() { return current; },
		set value(v: number) {

			current = v;
			block.set( { backgroundOpacity: v } );

		},
	};

}
