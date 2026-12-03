# Block и Panel

`Panel` — декларативная форма базового mesh-компонента `Block`. Он задаёт размер, фон, границу, padding и контейнер для `children`.

<DemoFrame name="block-gallery" title="Block Gallery" />

## Реализация

<<< ../examples/block-gallery.ts{ts:line-numbers}

## Основные свойства

| Свойство | Значения | Назначение |
| --- | --- | --- |
| `width`, `height` | число или процент | Размер в design px либо относительно родителя |
| `aspectRatio` | число | Вычисляет отсутствующую ширину или высоту |
| `padding`, `margin` | число или процент | Внутренний и внешний интервал |
| `gap` | число или процент | Расстояние между соседними детьми по `flexDirection` (не перед первым и не после последнего; складывается с их `margin`). Процент — от размера самого контейнера по главной оси |
| `backgroundColor` | CSS-цвет или hex | Цвет mesh-фона |
| `opacity` | `0…1` | Прозрачность фона или изображения |
| `borderRadius` | число | Радиус углов |
| `borderWidth` | число | Толщина границы |
| `borderColor` | CSS-цвет или hex | Цвет границы |
| `position` | `relative`, `absolute` | Участие во flex layout |

## Вложенный блок

```ts
{
    type: 'Panel',
    style: {
        width: '80%',
        height: 160,
        padding: 16,
        backgroundColor: '#24232e',
        borderRadius: 20,
    },
    children: [Content()],
}
```

Сейчас `padding` и `margin` являются единым значением для всех сторон. `paddingHorizontal`, `flexGrow` и `flexWrap` пока не поддерживаются.
