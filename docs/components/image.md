# Image

`Image` отображает обычную картинку, текстуру Three.js или регион автоматически собранного UI-атласа.

<DemoFrame name="image-gallery" title="Image Gallery" />

## Реализация

<<< ../examples/image-gallery.ts{ts:line-numbers}

## Масштабирование

| `imageFit` | Поведение |
| --- | --- |
| `stretch` | Растягивает текстуру до размеров компонента |
| `contain` | Показывает картинку целиком с сохранением пропорций |
| `cover` | Заполняет компонент и обрезает лишнее |

Если указана только ширина или высота, `@antonmoler/three-ui` вычислит вторую сторону после загрузки текстуры.

```ts
{
    type: 'Image',
    id: 'avatar',
    image: avatarImage,
    style: {
        width: 120,
        imageFit: 'contain',
        opacity: 1,
    },
}
```

## Variants

Variants загружаются во время `mount`, поэтому переключение не создаёт новый запрос и происходит синхронно:

```ts
{
    type: 'Button',
    id: 'mute',
    image: mutedImage,
    variants: {
        muted: mutedImage,
        unmuted: unmutedImage,
    },
    events: {
        press: ({ target }) => target.setVariant('unmuted'),
    },
}
```

При включённом atlas plugin отдельные исходные изображения автоматически заменяются общей текстурой и UV-регионами.
