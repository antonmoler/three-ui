# Анимации и события

Анимации объявляются рядом с компонентом, но запускаются событиями компонента или внешней игровой логикой.

<DemoFrame name="animation-lab" title="Animation Lab" />

Лаборатория показывает opacity, scale, процентные offsets, rotation, delay и повторный запуск из UI-логики.

::: details Код Animation Lab

<<< ../examples/animation-lab.ts{ts:line-numbers}

:::

## События кнопки

<DemoFrame name="button" title="Hover, press и ручной shader playback" />

```ts
animation: {
    hover: {
        to: { scale: 1.08 },
        duration: 0.18,
        ease: 'power2.out',
    },
    click: {
        to: { scale: 0.9 },
        duration: 0.1,
        yoyo: true,
        repeat: 1,
    },
},
events: {
    pointerEnter: ({ target }) => target.animate('hover'),
    press: ({ target }) => target.animate('click'),
},
```

Runtime использует один общий pointer dispatcher на canvas, а не отдельный браузерный listener для каждого UI-элемента.

## Поддерживаемые значения

| Поле | Назначение |
| --- | --- |
| `from`, `to` | `opacity`, `scale`, `x`, `y`, `rotation`, `groupOpacity` (всё поддерево разом) |
| `duration` | Продолжительность в секундах |
| `delay` | Задержка перед запуском |
| `ease` | Название GSAP ease |
| `repeat` | Количество дополнительных повторов, `-1` — бесконечно |
| `yoyo` | Меняет направление на каждом повторе |

## `ui` в обработчиках

Каждый callback получает `{ target, currentTarget, ui }`. `target` — сам узел (`animate`, `setText`, `setVariant`, `show`, `hide`…), `ui` — весь интерфейс: `show`, `hide`, `animate`, `activate`, `deactivate`, `setText`, `setImage`, `setVariant`, `setStyle`, `setShaderProgress`, `playShader`, `stopShader`, `playEffect`, `stopEffect`, `focus`, `clearFocus`.

```ts
events: {
    press: ({ target, ui }) => {
        target.animate('click');
        ui.setText('score', '1200');
        ui.deactivate('tutorial');
    },
},
```

## Управление из другого файла

```ts
ui.show('download-panel');
ui.hide('tutorial');
ui.animate('play-now', 'click');
ui.setVariant('mute', 'muted');
ui.setText('progress-label', '75%');
```

## Последовательности

Цепочки «показать карточку → посчитать очки → запульсировать кнопкой» и туториал-руку, которая жмёт кнопку, собирают таймлайны: `ui.element(id).timeline()`, `ui.timeline()`, `tapOn()`, `countTo()`. Они описаны в [Runtime API](../api/runtime.md#позиция-из-кода-и-таймлайны).

```ts
ui.timeline()
    .show('card')
    .together(t => t.animate('title', 'pop').countTo('score', 12480, { duration: 1 }))
    .animate('cta', 'pulse')
    .play();
```
