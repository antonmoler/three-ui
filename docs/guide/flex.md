# Flex layout

Flex используется по умолчанию для всех `Panel`. Синтаксис совпадает с основными свойствами React Native.

<DemoFrame name="flex-layout" title="Flex Layout Gallery" />

## Реализация

<<< ../examples/flex-layout.ts{ts:line-numbers}

## Направление

`flexDirection` поддерживает `row`, `row-reverse`, `column` и `column-reverse`.

## Распределение по основной оси

`justifyContent` поддерживает:

- `flex-start`;
- `flex-end`;
- `center`;
- `space-between`;
- `space-around`;
- `space-evenly`.

## Выравнивание по поперечной оси

`alignItems` поддерживает `flex-start`, `flex-end`, `center` и `stretch`. По умолчанию — `center` (не `stretch`, как в RN). `stretch` растягивает поперёк только детей без своего размера по этой оси, на контентную область родителя минус их margin; заданный `width`/`height` побеждает. В grid и при `flexWrap: 'wrap'` не растягивает.

## Размер по содержимому

Без `width`/`height` элемент берёт размер содержимого:

- Text — по своим строкам (ширина самой длинной, без переноса); с `maxWidth` или заданной шириной переносит и растёт вниз;
- Panel — по flow-детям: по главной оси подряд с `gap` и margin, поперёк — самый большой; плюс свой padding (absolute-дети не считаются);
- grid — колонки по самому большому ребёнку;
- пустая Panel — 1×1, как раньше.

```ts
{
    type: 'Panel',
    style: { flexDirection: 'row', gap: 8, padding: 12, backgroundColor: '#000', backgroundOpacity: 0.5, borderRadius: 16 },
    children: [Icon(), { type: 'Text', text: 'x250', style: { fontFamily: 'hud', fontSize: 32 } }],
} // плашка ровно под иконку и текст
```

Проценты у детей элемента, размер которого считается по содержимому, берутся от того, что было у него самого в родителе.

```ts
{
    type: 'Panel',
    style: {
        width: '100%',
        height: 120,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    children: [Left(), Center(), Right()],
}
```

## Растягивание: `flexGrow`

Свободное место по главной оси (что осталось внутри padding после размеров flow-детей, их margin и `gap`) делится между детьми с `flexGrow` пропорционально весу и прибавляется к их собственному размеру. Absolute-дети не считаются. Места нет — никто не растёт (сжатия, как `flexShrink`, нет).

```ts
{
    type: 'Panel',
    style: { flexDirection: 'row', width: 600, height: 80, gap: 10 },
    children: [
        { type: 'Panel', style: { width: 80, height: 80 } },           // иконка, 80
        { type: 'Panel', style: { height: 80, flexGrow: 1 } },         // полоска на всё остальное
    ],
}
```

## Перенос: `flexWrap`

`flexWrap: 'wrap'` переносит детей, которые не влезают по главной оси, на следующие строки (у `column` — в следующие колонки). Каждая строка раскладывается сама по себе через `justifyContent` и `alignItems`; строки идут через `gap` от начала поперечной оси (сверху для row, слева для column), а при `alignItems: 'center'` / `'flex-end'` вся пачка строк встаёт по центру или в конец.

```ts
{
    type: 'Panel',
    style: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-start', width: 340, height: 200, gap: 10 },
    children: rewards.map(Reward), // по 100 в ширину: по три в строку
}
```

`flexGrow` раздаёт место как в одной строке, без учёта переноса — вместе с `wrap` их лучше не смешивать.

`@antonmoler/three-ui` не имитирует весь CSS Flexbox: `flexShrink`, `flexBasis`, `alignContent` и `wrap-reverse` здесь нет.
