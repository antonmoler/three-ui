# @three/ui

A fork of [three-mesh-ui](https://github.com/felixmariotto/three-mesh-ui) — a small library for building 3D/VR user interfaces directly out of [three.js](https://threejs.org) `Object3D`s, no HTML/CSS involved. Same runtime model as upstream (real `Object3D`s, a flexbox-inspired layout engine, MSDF text) — this fork's changes are about the *codebase*, not the rendering approach:

- **Rewritten in TypeScript**, with real types for every public member (not the stub-only `// @todo add missing properties` types upstream ships) — including the mixin composition itself (`Block`/`Text`/`InlineBlock` are each built from several mixins; each mixin's `this` context is properly typed against what it actually needs, not `any`).
- **Split into tree-shakable subpath exports** — importing `@three/ui` alone never pulls in MSDF-specific code or the widget kit; you opt into each piece by importing its own subpath.
- **A small RN/CSS-flavoured widget kit** (`@three/ui/widgets`) built on top of the core `Block` primitive — `View`, `Button`, `Slider`, and friends.
- **A declarative, RN-`StyleSheet`-flavoured style layer** (`@three/ui/style`) — percent dimensions, breakpoints, and screen-edge anchoring resolved against a `Block` at apply-time, since `Block` itself only understands raw real-px numbers.

The core depends only on three.js. The optional `@three/ui/declarative` entry
also uses GSAP for descriptor-driven animations; both are supplied by the root
workspace in this internal fork.

## Install / import

The package is prepared for npm publication, but publishing is intentionally a
separate release step. In this monorepo it can still be consumed from its source
through workspace aliases. Once published, install the core peer dependency and
GSAP when using the declarative animation driver:

```sh
npm install @three/ui three gsap
```

The public API is split into tree-shakable subpaths:

```ts
import { Block, InlineBlock, update } from '@three/ui';
import { Text } from '@three/ui/text/msdf';
import { Button, View, Slider /* ... */ } from '@three/ui/widgets';
import { createStyles, applyStyle /* ... */ } from '@three/ui/style';
import { defineUI } from '@three/ui/declarative';
import { registerMSDFText } from '@three/ui/declarative/msdf';
import { uiAtlasPlugin, msdfFontPlugin } from '@three/ui/vite';
```

Only `@three/ui` is required for anything at all (`Block` + the flex engine). `text/msdf`, `components`, and `style` are separate so a consumer who never renders text, never uses the widget kit, or never uses the declarative style layer, never bundles that code.

Call `update()` once per frame (typically in your render loop) — same as upstream's `ThreeMeshUI.update()`:

```ts
function animate() {
    requestAnimationFrame(animate);
    update();
    renderer.render(scene, camera);
}
```

## Full-screen image UI example

`examples/full-screen-image-ui.ts` contains the reusable WebP-driven HUD, and
`examples/full-screen-image-ui-example.ts` shows its complete browser setup:
renderer, orthographic camera, image loading, resize, pointer handling, and
cleanup. The interface has a
top-left logo, a bottom-right mute button, and a plaque with a real flex-child
CTA button. The plaque is animated with GSAP from below the screen to a centre
position exactly 20% of the viewport height from the bottom edge.

The layout calculation is pure and covered for phone portrait, phone landscape,
and tablet viewports. Run it with:

```sh
bun test tests
```

### Run the Vite demo

The package root contains a Vite browser entrypoint built like the playable
application: `index.html` provides `#app`, while `examples/main.ts` always
starts the component-based declarative UI over the Three.js scene. `UIRuntime`
owns the UI scene, camera, resize and input. Bun is used as the package runner.

```sh
bun run dev
# production bundle
bun run build:demo
# preview dist-demo
bun run preview
```

### Build the npm package locally

`build:lib` creates an unminified, tree-shakable ES2020 ESM package in `dist`
and emits TypeScript declarations beside it. The final application bundler is
responsible for its own compatibility target and minification.

```sh
bun run build:lib
npm pack --dry-run --ignore-scripts
```

A linked checkout serves its TypeScript source to consumers that enable the
`source` export condition, but a consumer's `vite.config.ts` is loaded by Node
without that condition: the Vite plugins (`@three/ui/vite`) always run from
`dist`. After editing anything in `src/vite`, run `bun run build:lib` (or keep
`bun run watch:lib` running). `bun run check:dist` fails when any `src` file is
newer than `dist`.

Projects importing virtual MSDF font modules can add the client declarations to
their Vite environment file:

```ts
/// <reference types="@three/ui/vite/client" />
```

### Documentation site

The Markdown-first documentation lives in `docs` and is built with VitePress.
Live Three.js examples run in isolated iframe pages, while their implementation
is included directly from the same TypeScript files shown by the preview.

```sh
bun run docs:dev
bun run docs:build
bun run docs:preview
```

`DOCS_BASE=/repository-name/` can be used to reproduce a GitHub Pages project
path locally. `.github/workflows/docs.yml` calculates that base automatically
and deploys the static output when this library directory is used as the GitHub
repository root.

## Declarative UI

The higher-level `@three/ui/declarative` entry turns a plain descriptor tree
into Blocks, image textures, flex children, GSAP animations, and centralized
pointer handling. The complete layout lives in `examples/ui.ts` as a root
`UI({ children: [...] })` component. It does not decide when animations run;
files under `examples/logic` trigger them by element id. Its sound button
controls a Web Audio API `GainNode`.

```ts
import { defineUI } from '@three/ui/declarative';

const layout = {
    type: 'Panel',
	 id: 'download-panel',
    image: plaqueUrl,
    animation: {
        enter: {
            from: { opacity: 0, y: '120%' },
            to: { opacity: 1, y: 0 },
            duration: 0.3,
        },
    },
    children: [{
        type: 'Button',
		id: 'play-now',
        image: buttonUrl,
		variants: { default: buttonUrl, active: activeButtonUrl },
        animation: {
            enter: { from: { scale: 0 }, to: { scale: 1 }, duration: 0.4 },
			click: { from: { scale: 1 }, to: { scale: 1.12 }, duration: 0.15, yoyo: true, repeat: 1 },
        },
		events: {
			press: ({ target }) => target.animate('click'),
			pointerEnter: ({ target }) => target.setVariant('active'),
			pointerLeave: ({ target }) => target.setVariant('default'),
		},
    }],
};

export const ui = defineUI(layout);
await ui.mount({ renderer });

ui.show('download-panel');
ui.setVariant('play-now', 'active');

// after rendering the world scene
ui.render();
```

`events` groups every interaction listened to by a component. The runtime does
not create a browser listener for every node: one dispatcher on the renderer
canvas hit-tests only nodes that declare events. `ui.onPress(id, handler)` is
still available when project logic should stay in a separate module.

Grid and keyboard navigation are also declarative. Only `focusable` nodes take
part in spatial arrow navigation. `Enter` dispatches the same `press` callback
as pointer/touch, while `keyDown` bubbles to parents so a modal can handle
`Escape` in one place.

```ts
{
	type: 'Panel',
	id: 'choice-modal',
	style: {
		display: 'grid',
		gridTemplateColumns: 2,
		gap: 12,
	},
	events: {
		keyDown: event => {
			if (event.key === 'Escape') event.ui.deactivate('choice-modal');
		},
	},
	children: choices.map(choice => ({
		type: 'Button',
		id: choice.id,
		image: choice.image,
		focusable: true,
		events: {
			focus: ({ target }) => target.animate('select'),
			blur: ({ target }) => target.animate('deselect'),
			press: () => confirm(choice.id),
		},
	})),
}
```

### Vite plugins and `sharp`

`@three/ui/vite` (`uiAtlasPlugin`, `msdfFontPlugin`) needs
[`sharp`](https://sharp.pixelplumbing.com/) at build time; TTF/OTF fonts also
need `@playcanvas/font-tools`. Both are optional peer dependencies because the
runtime entries never use them, so install them in the consuming project:

```sh
bun add -d sharp @playcanvas/font-tools
```

Generated atlases and font subsets are cached under Vite's `cacheDir`, keyed by
their content and written atomically, so repeated and parallel builds sharing one
`cacheDir` reuse them safely. Entries unused for an hour are pruned.

### Automatic UI texture atlases

The optional Vite plugin packs static image imports from declarative component
folders into one or more WebP atlas pages. Component code stays unchanged;
scene textures outside the configured folders are not touched. Every page is
limited to 2048×2048, and another page is created when it fills up.

```ts
import { defineConfig } from 'vite';
import { uiAtlasPlugin } from '@three/ui/vite';

export default defineConfig({
    plugins: [
        uiAtlasPlugin({
            enabled: true,
            include: ['src/ui/components'],
            maxSize: 2048,
        }),
    ],
});
```

Set `enabled: false` to keep the same component code but load every imported
image as a normal standalone texture in both dev and production builds.

At runtime all nodes on the same page share one Three.js texture. Each node
receives only its generated UV rectangle, including images switched through
`variants`.

## Core: `Block`

Everything is a `Block` — a real `Object3D` with a background quad, optional flex children, and dozens of style-ish options applied via `.set()`:

```ts
import { Block } from '@three/ui';

const panel = new Block({
    width: 1.2,
    height: 0.7,
    padding: 0.05,
    backgroundColor: new THREE.Color(0x222222),
    backgroundOpacity: 0.9,
    borderRadius: 0.02,
});

scene.add(panel);
```

Changing anything on a live `Block` always goes through `.set()` — direct property assignment (`block.backgroundOpacity = 0.5`) is silently ignored, since `.set()` is what registers the change for the next `update()` pass:

```ts
panel.set({ backgroundOpacity: 0.5 });
```

### Layout options (real flexbox, not CSS — see below for the exact mapping)

```ts
new Block({
    // size
    width: 1,
    height: 0.4,
    padding: 0.02,             // single scalar, all four sides — no per-side values
    margin: 0.01,               // single scalar, applied by the *parent's* flex axis

    // flex
    contentDirection: 'row',    // 'row' | 'row-reverse' | 'column' | 'column-reverse'
    justifyContent: 'center',   // 'start' | 'end' | 'center' | 'space-between' | 'space-around' | 'space-evenly'
    alignItems: 'center',       // 'start' | 'end' | 'center' | 'stretch'

    // background
    backgroundColor: new THREE.Color(0x1a1a1a),
    backgroundOpacity: 1,
    backgroundTexture: someTexture,
    backgroundSize: 'cover',    // 'stretch' | 'contain' | 'cover'

    // border
    borderRadius: 0.02,         // single number, or [topLeft, topRight, bottomRight, bottomLeft]
    borderWidth: 0.005,
    borderColor: new THREE.Color(0xffffff),
    borderOpacity: 1,

    // misc
    offset: 0.01,                // z-depth nudge for nested Blocks (avoids z-fighting)
    hiddenOverflow: true,        // real clipping-plane-based clipping of children
    bestFit: 'none',             // 'none' | 'grow' | 'shrink' | 'auto' — text auto-sizing
});
```

`contentDirection`/`justifyContent`/`alignItems` use three-mesh-ui's own words (`'start'`/`'end'`, not CSS's `'flex-start'`/`'flex-end'`) — if you're layering your own RN-style naming on top of this (translating `'flex-start'` → `'start'` etc.), that's an app-level concern, not something this library does for you. There's no `flexWrap`/`flexGrow`/`flexBasis` — the layout engine doesn't implement wrapping or grow/shrink at all, so there's nothing honest to expose for them.

### Manual vs. real flex children

A child added via plain `parent.add(child)` is a genuine flex participant — its position is computed by `contentDirection`/`justifyContent`/`alignItems`/`margin`. If you need a child positioned by hand instead (a decoration at a fixed offset, not a flex sibling), set `child.autoLayout = false` before adding it — its `.position.x/y` is then never overwritten by the parent's layout pass:

```ts
const badge = new Block({ width: 0.1, height: 0.1 });
badge.autoLayout = false;
parent.add(badge);
badge.position.set(0.5, 0.3, 0); // stays put, ignored by parent's flex pass
```

## Text (`@three/ui/text/msdf`)

The only text backend shipped right now. Needs an MSDF font JSON + texture pair (a `fontFamily`/`fontTexture` pair set on the `Text` itself, or inherited from an ancestor `Block`):

```ts
import { Block } from '@three/ui';
import { Text } from '@three/ui/text/msdf';

const label = new Text({
    content: 'Hello, @three/ui',
    fontFamily: './assets/Roboto-msdf.json',
    fontTexture: './assets/Roboto-msdf.png',
    fontSize: 0.06,
    fontColor: new THREE.Color(0xffffff),
});

container.add(label); // container: a Block with the same fontFamily/fontTexture, or set them here
```

`Text` is a real flex/inline participant like anything else — its measured glyph dimensions feed back into the parent `Block`'s layout pass automatically.

## Declarative styles (`@three/ui/style`)

`Block.set()` only understands raw real-px numbers — no percentages, no breakpoints, no screen-edge anchoring (there's no `position: absolute`). `@three/ui/style` is a small, pure, RN-`StyleSheet`-flavoured layer that resolves that kind of style *against a basis* (a viewport, or a parent `Block`'s real size) into the raw numbers `Block.set()` actually takes. Nothing in it touches global/window state — every function takes its basis explicitly, so an app wanting "defaults to the current screen" ergonomics wraps these with its own viewport singleton at the call site.

```ts
import { Block } from '@three/ui';
import { createStyles, applyStyle, pickBreakpoint, type UIStyle } from '@three/ui/style';

// RN's own value spelling ('flex-start'/'flex-end') — translated to this
// library's differently-spelled equivalents ('start'/'end') by applyStyle.
const styles = createStyles({
    portrait: { width: '86%', bottom: 90, flexDirection: 'column' },
    landscape: { width: '30%', bottom: 20, flexDirection: 'row' },
});

const basis = { w: window.innerWidth, h: window.innerHeight, s: 1 }; // or your own viewport singleton
const bp = pickBreakpoint(basis); // 'portrait' | 'landscape' | 'tablet'

const panel = new Block();
applyStyle(panel, styles[bp === 'tablet' ? 'portrait' : bp], basis);
```

- `Dimension = number | \`${number}%\`` — a plain number is design px (scaled by the basis's `s`), a `'NN%'` string is a fraction of the basis's `w`/`h`. `resolveDimension()` resolves one by hand, for a value that isn't a full `UIStyle` field.
- `UIStyle` covers `width`/`height`/`margin`/`padding` (all `Dimension`), `flexDirection`/`justifyContent`/`alignItems` (RN spelling), `backgroundColor`/`backgroundOpacity`/`borderColor`/`borderOpacity`/`borderRadius`/`borderWidth`, and `bottom`/`top` (screen/basis-edge anchoring — the one thing with no `Block` equivalent at all).
- `applyStyle(block, style, basis)` resolves everything and `.set()`s it on `block` in one call, returning the resolved `{width, height}` in case a caller needs them for further manual layout.
- `resolveEdgeY(style, realHeightPx, basis)` / `hiddenEdgeY(realHeightPx, basis)` are the pure `bottom`/`top`-anchoring math on its own, for a caller whose real height comes from somewhere other than `style.height` (e.g. an aspect ratio known only after a texture loads) — same pattern as `applyStyle`'s own `bottom`/`top` handling, just without the synchronous-height requirement.
- `pickBreakpoint(basis, tabletMinPx?)` — the common landscape / tablet-portrait / phone-portrait 3-way split, `tabletMinPx` defaults to `700`.
- Lower-level: `anchorBottom`/`anchorTop`/`anchorBelowScreen` (design-px height, scaled by basis `s`) and their `*Real` siblings (already-resolved real-px height) — `applyStyle`/`resolveEdgeY`/`hiddenEdgeY` are built on these; reach for them directly only if you need edge-anchoring without the rest of `UIStyle`.

## Widget kit (`@three/ui/widgets`)

RN/CSS-flavoured components built on `Block`. **None of them listen for pointer events themselves** — this library has no built-in raycaster (never did, upstream or here). Every interactive widget exposes plain trigger methods (`press()`, `toggle()`, `setValue()`, `select()`, ...) for you to call once *your own* hit-testing (against `.position`/`.size`, or a raycaster if you're in WebXR) has determined a hit.

```ts
import {
    View, Button, Checkbox, Radio, RadioGroup, Switch, Slider,
    ScrollView, Modal, Tabs, Dropdown, Input,
} from '@three/ui/widgets';
```

### `View`

A plain container — the RN/`<div>` equivalent. Identical to `Block`, just named for intent.

```ts
const row = new View({ contentDirection: 'row', width: 0, height: 0 });
```

### `Button`

Real pressed/idle visual states via the library's own state system (`setupState`/`setState`), plus an `onClick` callback.

```ts
const buy = new Button({
    width: 0.4, height: 0.12,
    backgroundTexture: buyButtonTexture,
    onClick: () => purchase(),
});

// in your own hit-test / tap handler:
if (hit(buy, tapX, tapY)) buy.press(); // fires onClick, shows the pressed visual
// later (pointerup / pointerleave):
buy.release();
```

### `Checkbox`

```ts
const remember = new Checkbox({
    width: 0.06, height: 0.06,
    checked: true,
    onChange: (checked) => console.log('remember me:', checked),
});

remember.toggle();          // flips + fires onChange
remember.setChecked(false); // explicit
```

### `Radio` / `RadioGroup`

`Radio` alone has no notion of siblings — `RadioGroup` adds mutual exclusion.

```ts
const options = ['small', 'medium', 'large'].map((size) =>
    new Radio({ width: 0.06, height: 0.06 })
);

const group = new RadioGroup(options, (picked) => {
    console.log('picked index', options.indexOf(picked));
});

// on hit-test:
group.pick(options[1]!); // selects it, deselects the rest
```

### `Switch`

A track (`this`) + a `knob` child. No animation baked in — this library doesn't depend on a tween engine, so the knob jumps; animate `knob.position.x` yourself with whatever tweening your app already uses (gsap, etc.).

```ts
const sound = new Switch({ width: 0.14, height: 0.06, value: true });
sound.onChange = (on) => setMuted(!on);
sound.toggle();
```

### `Slider`

Track + knob, value `0..1`. Dragging isn't wired up — convert a pointer position to a `0..1` fraction yourself and call `setValue()`.

```ts
const volume = new Slider({ width: 0.5, height: 0.04, value: 0.8 });
volume.onChange = (v) => setVolume(v);

// in your drag handler:
volume.setValue(fractionAlongTrack);
```

### `ScrollView`

Real `hiddenOverflow` clipping (via the library's own clipping-plane system, not a fake visual crop). `container` is the child that actually moves — put your scrollable content inside it, not directly on the `ScrollView`.

```ts
const list = new ScrollView({ width: 0.5, height: 0.8 });
list.container.add(itemA, itemB, itemC);

// in your wheel/drag handler:
list.scrollBy(-deltaY);
```

### `Modal`

Hidden by default; `container` is where your modal's own content goes (not directly on the `Modal`, so an optional `backdrop` Block can sit behind it in the same group).

```ts
const confirmDialog = new Modal({ width: 0.6, height: 0.4, onClose: () => console.log('closed') });
confirmDialog.container.add(dialogText, confirmButton, cancelButton);
scene.add(confirmDialog);

confirmDialog.open();
// tap-outside-to-close: hit-test confirmDialog.backdrop yourself, then:
confirmDialog.close();
```

### `Tabs`

A genuine flex row of tab `Button`s (`header`) above a content area (`container`) that swaps visibility per active tab.

```ts
const settings = new Tabs({
    width: 1, height: 0.6,
    tabs: [
        { button: { backgroundTexture: audioIcon }, content: audioPage },
        { button: { backgroundTexture: videoIcon }, content: videoPage },
    ],
    onChange: (i) => console.log('active tab', i),
});

// on hit-test against one of settings.buttons[i]:
settings.setActiveIndex(1);
```

### `Dropdown<T>`

A `Button` (closed display) that reveals a flex-column `list` of option buttons when open.

```ts
const quality = new Dropdown<'low' | 'medium' | 'high'>({
    width: 0.4, height: 0.1,
    options: [
        { value: 'low', button: { content: 'Low' } },
        { value: 'medium', button: { content: 'Medium' } },
        { value: 'high', button: { content: 'High' } },
    ],
    onChange: (value) => setQuality(value),
});

// on hit-test against quality.toggleButton:
quality.toggle();
// on hit-test against one of quality.optionButtons[i]:
quality.select(i);
```

### `Input`

Renders `value` (or `placeholder` when empty) via the MSDF `Text` backend. **Does not capture keystrokes** — there's no DOM focus concept in a WebGL scene. Wire it to a hidden DOM/native input bridge when text entry is needed.

```ts
const nameField = new Input({
    width: 0.5, height: 0.08,
    placeholder: 'Your name',
    textOptions: { fontFamily: robotoJson, fontTexture: robotoTexture, fontSize: 0.04 },
    onChange: (value) => console.log('typed:', value),
});

// from your DOM/native input bridge:
nameField.setValue('Anton');
```

## What this fork deliberately does *not* add

- **No raycaster / pointer-event system.** Every interactive piece (including the widget kit) is hit-tested by the consumer. This matches how the library has always worked — adding one would be a real behavioral change, not a typing exercise.
- **No animation/tweening.** Nothing here depends on gsap or any tween library — widgets that visually transition (`Switch`, `Button`'s state swap) do so instantly; animate their properties externally if you want easing.
- **No `flexWrap`/`flexGrow`/`flexBasis`.** The layout engine never implemented them (upstream or here) — `contentDirection`/`justifyContent`/`alignItems`/`margin`/`padding` is the full real surface.
