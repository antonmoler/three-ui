# Шейдеры

Компонент принимает один shader или массив эффектов. Встроены `shine`, `blink` и направленный `progress`; большие кастомные эффекты можно хранить в `.glsl`-файлах.

<DemoFrame name="shader-lab" title="Shader Lab" />

::: details Код Shader Lab

<<< ../examples/shader-lab.ts{ts:line-numbers}

:::

## Shine

```ts
shader: {
    type: 'shine',
    name: 'hover-shine',
    color: '#ffffff',
    opacity: 0.8,
    width: 0.16,
    angle: 24,
    speed: 1.4,
    playback: {
        autoplay: false,
        duration: 1.2,
    },
},
events: {
    pointerEnter: ({ target }) => target.playShader('hover-shine'),
},
```

<DemoFrame name="button" title="Shine запускается при наведении" />

::: details Полный код кнопки

<<< ../examples/button.ts{ts:line-numbers}

:::

## Кастомный GLSL

```ts
import fragment from './fire.frag.glsl?raw';

const fireShader = {
    type: 'custom',
    name: 'fire',
    fragment,
    playback: {
        autoplay: true,
        loop: true,
    },
};
```

GLSL-файл должен экспортировать функцию `applyCustomShader(vec4 color, vec2 uv)`. Внутри доступны `u_localTime`, UV компонента и зарегистрированные uniforms.
