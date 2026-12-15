# Дерево и события

Вёрстка `@antonmoler/three-ui` — это declarative object tree: каждый объект описывает один mesh-компонент, а `children` формирует и layout, и иерархию событий.

```ts
const layout: UINode = {
    type: 'Panel',
    id: 'hud',
    style: { width: '100%', height: '100%', opacity: 0 },
    children: [Logo(), DownloadPanel(), MuteButton()],
};
```

## Поля UINode

| Поле | Тип | Назначение |
| --- | --- | --- |
| `type` | `Panel \| Image \| Button \| Text \| Particles` | Встроенный или зарегистрированный тип компонента |
| `id` | `string` | Адрес узла для runtime API |
| `style` | `UIDeclarativeStyle` | Размер, layout и внешний вид |
| `responsive` | `{ portrait?, landscape?, tablet? }` | Поправки стиля для breakpoint'а, применяются заново при resize |
| `image` | `string \| Texture \| UIAtlasImage` | Исходное изображение |
| `text` | `string \| UITextSpan[]` | Содержимое `Text`: строка или куски со своим стилем |
| `particles` | `UIParticleOptions` | Настройки `Particles` |
| `variants` | `Record<string, UIImage>` | Набор картинок, загружаемых при mount |
| `visible` | `boolean` | Начальная видимость без автоматической анимации |
| `focusable` | `boolean` | Участие в spatial keyboard navigation |
| `modal` | `boolean` | Блокировка input вне этого поддерева |
| `hitSlop` | `number \| { top?, right?, bottom?, left? }` | Расширение зоны нажатия, design px |
| `animation` | `UIAnimations` | Именованные GSAP-анимации |
| `shader` | `UIShader \| UIShader[]` | Один или несколько эффектов |
| `events` | `UIEvents` | Pointer/focus/keyboard callbacks |
| `children` | `UINode[]` | Вложенные компоненты |

Никакая opacity, press-анимация или hover-реакция не создаётся автоматически. В layout происходит только то, что объявлено явно.

## События

| Callback | Момент вызова |
| --- | --- |
| `pressStart` | Pointer down попал в компонент |
| `pressEnd` | Pointer отпущен после начатого press, даже снаружи |
| `press` | Успешный click/tap после release-анимации |
| `pointerEnter` / `pointerLeave` | Pointer вошёл или вышел |
| `focus` / `blur` | Изменилась keyboard-selection |
| `keyDown` | Клавиша на focus-узле или его родителе |

Все pointer-события обслуживает один listener canvas. Поэтому 100+ элементов не означают 100+ DOM event listeners.

## Modal lifecycle

<DemoFrame name="modal-lab" title="Pointer, touch, arrows, Enter и Escape" />

```ts
{
    type: 'Panel',
    id: 'selection-modal',
    visible: false,
    modal: true,
    animation: {
        enter: { from: { opacity: 0, scale: 0.72 }, to: { opacity: 1, scale: 1 } },
        exit: { to: { opacity: 0, scale: 0.82 } },
    },
    events: {
        keyDown: event => {
            if (event.key === 'Escape') event.ui.deactivate('selection-modal');
        },
    },
    children: choices,
}
```

::: details Полная реализация демо

<<< ../examples/modal-lab.ts{ts:line-numbers}

:::
