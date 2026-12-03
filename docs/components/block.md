# Block и Panel

`Panel` — декларативная форма базового mesh-компонента `Block`. Он задаёт размер, фон, границу, padding и контейнер для `children`.

<DemoFrame name="block-gallery" title="Block Gallery" />

## Реализация

<<< ../examples/block-gallery.ts{ts:line-numbers}

## Основные свойства

| Свойство | Значения | Назначение |
| --- | --- | --- |
| `width`, `height` | число или процент | Размер в design px либо относительно родителя. Не задан — по содержимому (см. ниже) |
| `minWidth`, `maxWidth`, `minHeight`, `maxHeight` | число или процент | Пределы размера, в том числе размера по содержимому |
| `aspectRatio` | число | Вычисляет отсутствующую ширину или высоту |
| `padding`, `margin` | число или процент | Внутренний и внешний интервал со всех сторон |
| `paddingTop` … `paddingLeft`, `marginTop` … `marginLeft` | число или процент | Одна сторона поверх общего значения. Неровный padding сдвигает содержимое |
| `gap` | число или процент | Расстояние между соседними детьми по `flexDirection` (не перед первым и не после последнего; складывается с их `margin`). Процент — от размера самого контейнера по главной оси |
| `flexGrow` | число | Доля свободного места в родителе, см. [Flex](../guide/flex.md) |
| `backgroundColor` | CSS-цвет или hex | Цвет mesh-фона |
| `opacity` | `0…1` | Прозрачность фона или изображения (только самого узла) |
| `groupOpacity` | `0…1` | Прозрачность всего поддерева, детей включая |
| `borderRadius` | число | Радиус углов |
| `borderWidth` | число | Толщина границы |
| `borderColor` | CSS-цвет или hex | Цвет границы |
| `shadowColor`, `shadowOpacity`, `shadowRadius`, `shadowSpread`, `shadowOffset` | | Мягкая тень или glow под узлом |
| `imageSlice`, `imageSliceScale` | число | 9-slice картинки фона |
| `overflow` | `visible`, `hidden` | Обрезка детей по контентной области |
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

## Размер по содержимому

Без `width`/`height` Panel растёт под flow-детей: по главной оси они идут подряд с `gap` и margin, поперёк берётся самый большой, плюс свой padding. Плашка под иконку и счёт не требует ручных размеров:

```ts
{
    type: 'Panel',
    style: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, backgroundColor: '#2f2d3b', borderRadius: 12 },
    children: [CoinIcon(), { type: 'Text', text: 'x250', style: { fontFamily: 'hud', fontSize: 18 } }],
}
```

Пустая Panel без размера — 1×1. Подробнее — в [Flex layout](../guide/flex.md#размер-по-содержимому).

## Тень и glow

Любой `shadow*` ключ включает мягкую тень под узлом. Скругление она берёт из `borderRadius`, гаснет вместе с `opacity` и `groupOpacity` узла, обрезается `overflow: 'hidden'` предков.

```ts
// Тень: смещена вниз, тёмная.
style: { borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.7, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } }

// Glow: без смещения, яркий цвет, чуть шире самого узла.
style: { borderRadius: 12, shadowColor: '#ffe66b', shadowOpacity: 0.8, shadowRadius: 14, shadowSpread: 2 }
```

`shadowRadius` — размытие, `shadowSpread` — насколько тень шире узла (оба в design px).

## 9-slice

`imageSlice` режет картинку фона на 9 частей: углы остаются как нарисованы, края тянутся в одну сторону, середина — в обе. Одна картинка кнопки или панели подходит под любой размер.

```ts
{
    type: 'Image',
    image: panelFrame,             // 96 × 96, скругление 24 px
    style: {
        width: 240, height: 56,
        imageSlice: 24,            // где кончаются углы, px картинки: число или [top, right, bottom, left]
        imageSliceScale: 0.6,      // во сколько design px выходит один px картинки в углах
    },
}
```

## Обрезка детей

`overflow: 'hidden'` обрезает детей по контентной области (внутри padding), включая их тени и частицы. Обрезанное нельзя тапнуть. Подробнее — в [Вёрстке](../guide/layout.md#обрезка-overflow).

## Прозрачность группы

`opacity` у Panel — прозрачность только её фона: дети остаются как есть (так прозрачную Panel удобно использовать как контейнер). Чтобы погасить узел целиком, с детьми, их текстом и тенями, есть `groupOpacity`. Она работает и как стиль, и как анимируемое значение:

```ts
{
    type: 'Panel', id: 'card',
    style: { opacity: 0, groupOpacity: 1 },
    animation: {
        exit: { to: { groupOpacity: 0 }, duration: 0.25 },   // вся карточка гаснет разом
    },
    children: [Title(), PlayButton()],
}
```

Вложенные `groupOpacity` перемножаются.
