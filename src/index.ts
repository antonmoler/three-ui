import Block from './components/Block.js';
import InlineBlock from './components/InlineBlock.js';
import UpdateManager from './components/core/UpdateManager.js';
import FontLibrary from './components/core/FontLibrary.js';
export type { BlockOptions } from './components/core/MeshUIComponent.js';
import * as TextAlign from './utils/inline-layout/TextAlign';
import * as Whitespace from './utils/inline-layout/Whitespace';
import * as JustifyContent from './utils/block-layout/JustifyContent';
import * as AlignItems from './utils/block-layout/AlignItems';
import * as ContentDirection from './utils/block-layout/ContentDirection';
export { loadBlockTexture, blockAspect, opacityHandle } from './utils/textureHelpers.js';

// NOTE: `Text` is deliberately NOT exported from this root entry. Text
// rendering is a swappable backend (see `text/msdf`), so it only lives at
// its own subpath — importing `@antonmoler/three-ui` alone never pulls in MSDF-specific
// code (glyph geometry, kerning, font JSON parsing), only whichever text
// backend a consumer actually imports gets bundled.

export const update = (): void => UpdateManager.update();

export { Block };
export { InlineBlock };
export { FontLibrary };
export { TextAlign };
export { Whitespace };
export { JustifyContent };
export { AlignItems };
export { ContentDirection };
