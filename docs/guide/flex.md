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

`alignItems` поддерживает `flex-start`, `flex-end`, `center` и `stretch`.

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

`@three/ui` не имитирует весь CSS Flexbox: `flexShrink`, `flexBasis`, `alignContent` и `wrap-reverse` здесь нет.
