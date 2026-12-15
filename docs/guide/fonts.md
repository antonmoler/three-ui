# MSDF-шрифты

Шрифт генерируется на этапе Vite build из TTF/OTF, а в runtime регистрируются только JSON-метрики и atlas texture.

```ts
import { msdfFontPlugin } from '@antonmoler/three-ui/vite';

msdfFontPlugin({
    fonts: {
        hud: {
            source: 'src/fonts/Roboto.ttf',
            characters: '0123456789%$',
            pxRange: 4,
        },
    },
});
```

```ts
import hud from 'virtual:three-ui-font/hud';
import { defineMSDFFonts, registerMSDFText } from '@antonmoler/three-ui/declarative/msdf';

registerMSDFText(defineMSDFFonts({ hud }));
```

Для типов виртуального импорта добавьте в `vite-env.d.ts`:

```ts
/// <reference types="@antonmoler/three-ui/vite/client" />
```

Внешний вид текста задаётся непосредственно в декларативной вёрстке через `fontFamily`, `fontSize`, `fontWeight`, `letterSpacing`, `textStrokeWidth` и `textStrokeColor`.
