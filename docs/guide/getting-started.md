# Установка

`@antonmoler/three-ui` распространяется как ESM-библиотека. Three.js является обязательной peer dependency, а GSAP нужен декларативному animation driver.

```sh
npm install @antonmoler/three-ui three gsap
```

## Первый интерфейс

```ts
import { WebGLRenderer } from 'three';
import { defineUI } from '@antonmoler/three-ui/declarative';

const renderer = new WebGLRenderer({ antialias: true });
document.body.append(renderer.domElement);

const ui = defineUI({
    type: 'Panel',
    style: {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    children: [{
        type: 'Button',
        id: 'play-now',
        style: {
            width: 240,
            height: 90,
            backgroundColor: '#6658eb',
            opacity: 1,
        },
    }],
});

await ui.mount({ renderer });
ui.root.enter();

renderer.setAnimationLoop(() => {
    renderer.clear();
    ui.render();
});
```

<DemoFrame name="basic-layout" title="Первый responsive layout" />

## Полный исходник preview

::: details Показать пример

<<< ../examples/basic-layout.ts{ts:line-numbers}

:::

::: details Общий Three.js runtime примеров

<<< ../examples/runtime.ts{ts:line-numbers}

:::
