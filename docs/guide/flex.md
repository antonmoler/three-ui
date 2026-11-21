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

`@three/ui` пока не имитирует весь CSS Flexbox: здесь намеренно нет `flexWrap`, `flexGrow`, `flexShrink` и `flexBasis`.
