/**
 * The MSDF text backend — one of potentially several text-rendering backends
 * this library can expose under `@antonmoler/three-ui/text/*` (e.g. a future canvas- or
 * SDF-based one). Importing this subpath (rather than the root `@antonmoler/three-ui`)
 * is what actually pulls in MSDF-specific code: glyph geometry (MSDFText),
 * font JSON parsing/kerning (MSDFText). A consumer who never imports a text
 * backend at all never bundles any of it.
 */
export { default as Text } from './Text.js';
