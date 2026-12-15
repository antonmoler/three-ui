# @antonmoler/three-ui

UI for Three.js, drawn in WebGL: panels, MSDF text, images, buttons and particles, laid out with flexbox and grid and animated with GSAP. Made for playable ads and in-game HUDs, where the UI has to live inside the same canvas as the game.

It's a TypeScript fork of [three-mesh-ui](https://github.com/felixmariotto/three-mesh-ui), in two layers:

- **Declarative** (`@antonmoler/three-ui/declarative`): describe the UI as a tree of plain objects with CSS-like styles. The runtime handles layout, resizing, input, animation and disposal. Start here.
- **Core** (`@antonmoler/three-ui`): the three-mesh-ui `Block` / `Text` API, set by hand and refreshed with `update()` every frame. Use it for UI placed in a 3D scene, or when you want full control.

The full guide (in Russian, with live demos) lives in [`docs/`](docs). Run it with `bun run docs:dev`.

## Contents

- [Install](#install)
- [Quick start](#quick-start)
- [The declarative tree](#the-declarative-tree)
  - [Layout](#layout)
  - [Looks](#looks)
  - [Text and fonts](#text-and-fonts)
  - [Events and animations](#events-and-animations)
  - [Runtime API](#runtime-api)
  - [Timelines and scripted motion](#timelines-and-scripted-motion)
  - [Particles](#particles)
  - [Input, focus and modals](#input-focus-and-modals)
- [Vite plugins](#vite-plugins)
- [Testing](#testing)
- [The core API](#the-core-api)
- [Known limits](#known-limits)
- [Development](#development)
- [License](#license)

## Install

```sh
bun add @antonmoler/three-ui three gsap
```

| Peer dependency | Needed for |
| --- | --- |
| `three` `>=0.185.1 <0.190.0` | Everything |
| `gsap` `^3.15` | Declarative animations (optional otherwise) |
| `vite` `^7`, `sharp` `^0.34` | The Vite plugins: MSDF fonts and image atlases |
| `@playcanvas/font-tools` `~0.1.2` | Building MSDF fonts from `.ttf` / `.otf` |

Entry points:

| Import | What it gives you |
| --- | --- |
| `@antonmoler/three-ui` | Core: `Block`, `InlineBlock`, `FontLibrary`, `update()`, enums |
| `@antonmoler/three-ui/text/msdf` | Core MSDF `Text` |
| `@antonmoler/three-ui/declarative` | `defineUI`, `UIRuntime`, `registerParticles`, `registerUIComponent`, state helpers |
| `@antonmoler/three-ui/declarative/msdf` | `registerMSDFText`, `defineMSDFFonts`: the declarative `Text` component |
| `@antonmoler/three-ui/widgets` | Core widget kit: `View`, `Button`, `Checkbox`, `Radio`, `Switch`, `Slider`, `ScrollView`, `Modal`, `Tabs`, `Dropdown`, `Input` |
| `@antonmoler/three-ui/style` | Style helpers for the core layer: `createStyles`, `applyStyle`, `pickBreakpoint`, … |
| `@antonmoler/three-ui/vite` | `msdfFontPlugin`, `uiAtlasPlugin` |
| `@antonmoler/three-ui/vite/client` | Types for the plugins' virtual modules |
| `@antonmoler/three-ui/testing` | Font stubs for `bun test` |

Every entry point also exports its TypeScript source under the `source` export condition. A linked checkout can then be used without building `dist`:

```ts
// vite.config.ts of the app
resolve: { conditions: ['source', ...defaultClientConditions], dedupe: ['three', 'gsap'] }
```

## Quick start

```ts
import { WebGLRenderer } from 'three';
import { defineUI } from '@antonmoler/three-ui/declarative';
import { registerMSDFText, defineMSDFFonts } from '@antonmoler/three-ui/declarative/msdf';
import hud from 'virtual:three-ui-font/hud'; // built by msdfFontPlugin, see below

registerMSDFText(defineMSDFFonts({ hud }));

const renderer = new WebGLRenderer({ antialias: true });
renderer.autoClear = false;
document.body.append(renderer.domElement);

const ui = defineUI({
    type: 'Panel',
    style: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
    children: [{
        type: 'Button', id: 'play',
        style: { paddingTop: 18, paddingBottom: 18, paddingLeft: 40, paddingRight: 40, backgroundColor: '#6658eb', borderRadius: 24 },
        animation: { press: { to: { scale: 0.92 }, duration: 0.08, yoyo: true, repeat: 1 } },
        events: { press: ({ target }) => target.animate('press') },
        children: [{ type: 'Text', text: 'PLAY', style: { fontFamily: 'hud', fontSize: 40, color: '#ffffff' } }],
    }],
});

await ui.mount({ renderer });   // designWidth defaults to 390
ui.root.enter();

renderer.setAnimationLoop(() => {
    renderer.clear();
    // …render the game…
    ui.render();                 // its own scene and orthographic camera, drawn on top
});
```

`mount()` takes `{ renderer, designWidth?, designHeight?, textureLoader? }`. Numbers in styles are **design pixels**: the UI is scaled so that `designWidth` (and `designHeight`, if given) fits the canvas. The runtime watches the canvas size, relays the tree out on resize and picks the responsive breakpoint. `ui.dispose()` removes listeners, stops animations and frees GPU resources.

## The declarative tree

A node is `{ type, id?, style?, responsive?, children?, … }`. Built-in types:

| Type | What it is |
| --- | --- |
| `Panel` | A box: background, border, radius, shadow, children |
| `Image` | A box filled with an image (URL, `Texture`, or atlas region), with `variants` to swap instantly |
| `Button` | A pressable `Panel` |
| `Text` | MSDF text, after `registerMSDFText()` |
| `Particles` | An instanced particle emitter, after `registerParticles()` |

Add your own with `registerUIComponent(type, factory)`.

### Layout

Flexbox by default, in design pixels or percentages of the parent:

```ts
{
    type: 'Panel',
    style: {
        flexDirection: 'row',            // row | column | row-reverse | column-reverse
        justifyContent: 'space-between',
        alignItems: 'center',            // the default; 'stretch' fills the cross axis
        flexWrap: 'wrap', gap: 12,
        padding: 16, paddingLeft: 32, marginTop: 8, // one value for all sides, or per side
        width: '90%', maxWidth: 600,     // no height: sized by its content
    },
    children: [
        { type: 'Panel', style: { flexGrow: 1 } },   // takes the spare room
        { type: 'Panel', style: { width: 80 } },
    ],
}
```

- **Size from content.** Leave `width` or `height` out and the node takes the size of what it holds: `Text` its lines, `Panel` its children, `Image` its picture.
- **`flexGrow`** shares the free main-axis room by weight. **`flexWrap: 'wrap'`** breaks children into lines.
- **Grid:** `display: 'grid'`, `gridTemplateColumns: 3`, `gap`. All cells are equal.
- **Absolute:** `position: 'absolute'` with `top`/`right`/`bottom`/`left`, outside the flow. Use `zIndex` for order.
- **Responsive:** `responsive: { portrait: {...}, landscape: {...}, tablet: {...} }` patches the style per breakpoint.
- **Clipping:** `overflow: 'hidden'` cuts children (text, images, shadows, particles) to the content box. Clipped parts can't be tapped.
- **Hit area:** `hitSlop: 16` (or per side) on the node enlarges a small button's tap zone without changing its look.

### Looks

| Style | Does |
| --- | --- |
| `backgroundColor`, `backgroundOpacity`, `opacity` | Fill and its opacity |
| `borderRadius`, `borderWidth`, `borderColor` | Rounded corners, border |
| `shadowColor`, `shadowOpacity`, `shadowRadius`, `shadowSpread`, `shadowOffset` | A soft shadow, or a glow with no offset and a bright colour |
| `imageSlice`, `imageSliceScale` | 9-slice an image: corners stay crisp while the box stretches |
| `groupOpacity` | Fades the whole subtree (backgrounds, text, images, shadows) as one |
| `transformOrigin` | Pivot for scale and rotation |

`shader` adds GPU effects to a node: built-in `shine`, `blink` and directional `progress`, or a custom fragment shader (`.glsl` imports work). Effects can autoplay, or be driven with `playShader`, `stopShader` and `setShaderProgress`.

Images from component folders can be packed into atlases at build time. See [`uiAtlasPlugin`](#vite-plugins).

### Text and fonts

```ts
{ type: 'Text', id: 'score', text: '0', style: { fontFamily: 'hud', fontSize: 48, color: '#fff' } }

// rich text: runs with their own colour, size, weight or outline
{ type: 'Text', text: [{ text: 'x2 ', style: { color: '#ffd84a' } }, { text: 'BONUS' }] }
```

| Style | Does |
| --- | --- |
| `fontSize`, `fontWeight`, `color`, `textAlign`, `letterSpacing` | Usual text styling |
| `textFit: 'shrink' \| 'grow' \| 'auto'` | Fits the font size to the box |
| `textBoxEdge: 'cap'` | Trims the box to cap height, so text centres optically |
| `textStrokeWidth`, `textStrokeColor`, `textStrokeExpand` | Outline |
| `backgroundColor` | A plate behind the text |

Fonts are MSDF atlases. `msdfFontPlugin` builds them from a `.ttf` or from a ready MSDF JSON + PNG at build time, and you import them as `virtual:three-ui-font/<name>`.

### Events and animations

Animations are declared on the node and started by events or game code:

```ts
{
    type: 'Button', id: 'cta',
    animation: {
        enter: { from: { opacity: 0, scale: 0.6 }, to: { opacity: 1, scale: 1 }, duration: 0.3, ease: 'back.out' },
        pulse: { to: { scale: 1.08 }, duration: 0.4, yoyo: true, repeat: -1 },
    },
    events: {
        pointerEnter: ({ target }) => target.animate('pulse'),
        press: ({ target, ui }) => { ui.setText('score', '1200'); ui.hide('tutorial'); },
    },
}
```

- Animatable: `opacity`, `scale`, `x`, `y` (also as percentages), `rotation`, `groupOpacity`.
- Options: `duration`, `delay`, `ease`, `repeat`, `yoyo`.
- `enter` and `exit` run on `show` / `hide`.
- Events: `press`, `pressStart`, `pressEnd`, `pointerEnter`, `pointerLeave`, `focus`, `blur`, `keyDown`.
- Handlers get `{ target, currentTarget, ui }`: the node's controller, and the whole UI.

One pointer dispatcher on the canvas hit-tests the whole tree. There are no per-element DOM listeners.

### Runtime API

| Method | Does |
| --- | --- |
| `show(id)` / `hide(id)` | Show with `enter` / play `exit`, then hide |
| `activate(id)` / `deactivate(id)` | Turn a subtree and its input on / off |
| `animate(id, name)` | Play a named animation |
| `setText(id, text)` | Change text (a string or spans) |
| `setStyle(id, patch)` | Patch a style and relay out |
| `setImage(id, image)` / `setVariant(id, name)` | Swap an image |
| `playShader` / `stopShader` / `setShaderProgress` | Drive shader effects |
| `playEffect(id)` / `stopEffect(id)` | Start / stop `Particles` |
| `onPress(id, handler)` | Hook game logic up apart from the layout |
| `get(id)` | The runtime node and its `Block` |
| `element(id)` | A controller: `setPosition`, `moveTo`, `attachTo`, `resetPosition`, `timeline()`, `tapOn()`, `countTo()` |
| `timeline()` | A timeline across several elements |
| `idle({ delay, onIdle })` / `activity()` | Inactivity timer, e.g. to show a hint hand |
| `setInputEnabled(on)` | Let the canvas events through to the game |
| `refreshLayout()` | Re-read the canvas size and relay out now |
| `viewport` | `{ w, h, s }`: canvas size and design-px scale |

### Timelines and scripted motion

```ts
// A tutorial hand: slides in, then taps the button forever.
ui.element('hand').tapOn('play', { targetPress: ['pressDown', 'pressUp'] });

// The same, step by step.
ui.element('hand').timeline()
    .from({ x: '50%', y: '110%', space: 'viewport' })
    .together(t => t.toTarget('play', { duration: 0.45 }).animate('fadeIn'))
    .attachTo({ target: 'play' })
    .loop()                       // everything below repeats
    .waitFor(0.6).animate('tapDown').animate('tapUp')
    .play();

// Several elements in sequence.
ui.timeline()
    .show('card')
    .together(t => t.animate('title', 'pop').countTo('score', 12480, { duration: 1 }))
    .animate('cta', 'pulse')
    .play();
```

Positions set from code (`setPosition`, `moveTo`, `attachTo`) survive relayouts and resizes until `resetPosition()`.

### Particles

```ts
import { registerParticles } from '@antonmoler/three-ui/declarative';
registerParticles();

{
    type: 'Particles', id: 'confetti',
    style: { position: 'absolute', width: '100%', height: '100%', zIndex: 30 },
    particles: {
        capacity: 90, rate: 360, lifetime: [1.8, 3.2], size: [8, 13],
        velocityY: [-140, 30], accelerationY: -260, colors: ['#f69ddc', '#62d6ff'], spawn: 'top',
    },
}

ui.playEffect('confetti');
```

A number is a fixed value and a `[min, max]` pair is random per particle. All particles of an emitter are drawn in one instanced draw call.

### Input, focus and modals

- `focusable: true` nodes are reachable with the arrow keys. `Enter` presses them.
- Use `ui.focus(id)` / `ui.clearFocus()` to move focus from code.
- `modal: true` blocks input to everything behind the node while it is shown. `modalExempt: true` keeps a global control (e.g. a mute button) interactive anyway.
- `ui.keyDown(key)` feeds keys from a native wrapper or a test.

## Vite plugins

```ts
// vite.config.ts
import { msdfFontPlugin, uiAtlasPlugin } from '@antonmoler/three-ui/vite';

export default defineConfig({
    plugins: [
        msdfFontPlugin({
            fonts: {
                hud: { source: 'src/fonts/Hud.ttf', characters: '0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
                // or a pre-built atlas: { source: 'hud-msdf.json', texture: 'hud-msdf.png' }
            },
        }),
        uiAtlasPlugin({ enabled: true, include: ['src/ui/components'] }),
    ],
});
```

**`msdfFontPlugin`** serves each font as `virtual:three-ui-font/<name>`.

| Option | Default | Does |
| --- | --- | --- |
| `source` | | `.ttf`/`.otf` (needs `@playcanvas/font-tools`), or an MSDF `.json` |
| `texture` | | The atlas PNG for a `.json` source |
| `characters` | | Glyphs to bake |
| `scan` | | Files or folders to collect glyphs from (static `text` and `setText` strings), when `characters` is left out |
| `maxSize` | `512` | Max atlas side |
| `pxRange` | `4` | MSDF distance range |
| `glyphSize` | `64` | Glyph size in the atlas |

**`uiAtlasPlugin`** packs statically imported images inside `include` folders into WebP atlases. Options: `maxSize` (default `2048`) and `padding` (default `2`). At runtime the elements share one texture with different UVs. With `enabled: false` the same code uses separate images.

Both plugins need `sharp`. Results are cached in Vite's `cacheDir` and rebuilt only when a source changes.

For the virtual modules' types, add this to a `.d.ts` in the app:

```ts
/// <reference types="@antonmoler/three-ui/vite/client" />
```

## Testing

Under `bun test` there is no Vite to serve the virtual fonts. `@antonmoler/three-ui/testing` stubs them:

```ts
import { mock } from 'bun:test';
import { stubVirtualFonts, stubMSDFFont } from '@antonmoler/three-ui/testing';

stubVirtualFonts(mock.module, ['hud']);   // virtual:three-ui-font/hud → a stub font
```

A declarative tree can be mounted headlessly with an explicit viewport, then checked through `ui.get(id).block`:

```ts
const ui = defineUI(tree);
await ui.root.mount(ui.scene, { viewport: { w: 1000, h: 1000, s: 1 } });
```

## The core API

The original three-mesh-ui model: blocks with options, nested with `add()`, refreshed once per frame.

```ts
import { Block, update } from '@antonmoler/three-ui';
import { Text } from '@antonmoler/three-ui/text/msdf';

const panel = new Block({
    width: 1.2, height: 0.5, padding: 0.05,
    contentDirection: 'column', justifyContent: 'center', alignItems: 'center',
    backgroundColor: 0x222233, borderRadius: 0.05,
});
panel.add(new Text({
    content: 'Hello',
    fontFamily: './assets/Roboto-msdf.json',
    fontTexture: './assets/Roboto-msdf.png',
    fontSize: 0.08,
}));
scene.add(panel);

panel.set({ backgroundOpacity: 0.8 }); // change options later with set()

renderer.setAnimationLoop(() => {
    update();                          // layout + text, once per frame
    renderer.render(scene, camera);
});
```

- Core sizes are scene units, not pixels.
- Set `autoLayout = false` on a block to position it yourself.
- `llms.txt` has the core's rules in short form.
- `@antonmoler/three-ui/widgets` adds ready core controls (Button, Checkbox, Slider, ScrollView, Tabs, Dropdown, Input, …).
- `@antonmoler/three-ui/style` maps CSS-like styles and breakpoints onto core blocks.

## Known limits

- No `flexShrink`, `flexBasis`, `alignContent` or `wrap-reverse`.
- The default `alignItems` is `center`, not `stretch` as in CSS or React Native.
- In an auto-sized node, a child's percentage size resolves against the parent's basis, not the content size.
- `overflow: 'hidden'` clips to a rectangle (not to `borderRadius`), at the content box (inside padding).
- `groupOpacity` doesn't fade particles.
- Grid cells are all the same size: there are no track templates.

## Development

```sh
bun install
bun run dev              # demo pages (Vite)
bun run docs:dev         # the docs site with live demos
bun run test             # bun test tests
bun run typecheck        # library
bun run typecheck:docs   # docs examples against the source
bun run build:lib        # dist/: Vite library build + .d.ts
bun run watch:lib        # the same, on change
bun run check:dist       # every export resolves in dist/
bun run docs:build       # static docs; DOCS_BASE sets the base path
```

`prepublishOnly` runs typecheck, typecheck:docs, tests, build:lib and check:dist. The docs deploy through `.github/workflows/docs.yml`.

## License

MIT. Based on three-mesh-ui © 2020 Félix Mariotto.
