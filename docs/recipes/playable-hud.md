# Полный playable HUD

Один UI-root может состоять из маленьких независимых функций-компонентов. Ассеты и локальное состояние остаются внутри компонента, а экран только собирает их через `children`.

<DemoFrame name="playable-hud" title="Logo, CTA, mute и карточки поверх Three.js scene" />

```ts
const downloadPanel = DownloadPanel();

export const layout = UI({
    children: [
        Logo(),
        MuteButton(),
        downloadPanel,
        TutorialCard(),
        StoryCard(),
    ],
});
```

## Почему компоненты хранят ассеты сами

`MuteButton()` импортирует `muted.webp` и `unmuted.webp` внутри своего файла. Экрану не нужно знать, какие конкретно картинки нужны кнопке. Vite atlas plugin всё равно находит эти импорты и при включённой упаковке заменяет их atlas-regions.

`variants` загружаются во время mount, поэтому переключение не ждёт сеть и не мигает:

```ts
export function MuteButton(): UINode {
    let muted = true;

    return {
        type: 'Button',
        id: 'sound',
        image: soundOff,
        variants: { muted: soundOff, unmuted: soundOn },
        events: {
            press: ({ target }) => {
                muted = !muted;
                target.setVariant(muted ? 'muted' : 'unmuted');
            },
        },
    };
}
```

## Открытие следующих элементов

Скрытые карточки не обязаны заменять CTA. Их можно активировать независимо и вывести из разных частей экрана:

```ts
events: {
    press: ({ target, ui }) => {
        target.animate('click');
        ui.activate('tutorial-card');
        ui.activate('story-card');
    },
}
```

::: details Полная сборка recipe demo

<<< ../examples/playable-hud.ts{ts:line-numbers}

:::
