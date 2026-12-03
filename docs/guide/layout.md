# Вёрстка и Grid

Размеры могут задаваться числами в design pixels или процентами от родителя. Корневой `Panel` обычно занимает весь viewport, а остальные компоненты располагаются внутри через `children`.

<DemoFrame name="grid" title="Responsive grid из четырёх элементов" />

## Grid

```ts
{
    type: 'Panel',
    style: {
        display: 'grid',
        gridTemplateColumns: 2,
        width: '84%',
        height: '76%',
        gap: 16,
    },
    children: items,
}
```

Наведение работает мышью и touch pointer events. Стрелки выбирают `focusable`-элементы, `Enter` подтверждает выбор.

::: details Полная реализация

<<< ../examples/grid.ts{ts:line-numbers}

:::

## Большая сетка

Для десятков интерактивных элементов синтаксис остаётся тем же. Runtime не создаёт отдельный DOM-listener на каждую кнопку: canvas использует один pointer-dispatcher и выполняет hit test внутри UI.

<DemoFrame name="grid-lab" title="60 интерактивных элементов в сетке 10 × 6" />

```ts
{
    type: 'Panel',
    style: {
        display: 'grid',
        gridTemplateColumns: 10,
        width: '92%',
        height: '76%',
        gap: 8,
    },
    children: items,
}
```

::: details Полная реализация performance-примера

<<< ../examples/grid-lab.ts{ts:line-numbers}

:::

## Основные style-поля

| Поле | Назначение |
| --- | --- |
| `width`, `height` | Размер числом или процентом |
| `flexDirection` | `row`, `column` и reverse-варианты |
| `justifyContent` | Распределение по главной оси |
| `alignItems` | Выравнивание по поперечной оси |
| `display: 'grid'` | Включает равномерную сетку |
| `gridTemplateColumns` | Количество колонок |
| `position: 'absolute'` | Исключает элемент из flex-flow |
| `top/right/bottom/left` | Привязка к краям родителя |

## Обрезка: `overflow`

`overflow: 'hidden'` обрезает детей по контентной области (внутри padding): текст, картинки, тени, частицы, вложенных детей. Обрезанную часть нельзя тапнуть. Обрезка прямоугольная: скругление `borderRadius` она не повторяет. Рендереру `localClippingEnabled` включает сам `UIRuntime`, как только где-то встречается `overflow: 'hidden'`.

```ts
{
    type: 'Panel',
    style: { width: 300, height: 24, overflow: 'hidden', backgroundColor: '#222' },
    children: [{ type: 'Panel', id: 'fill', style: { width: 300, height: 24, backgroundColor: '#4caf50' } }],
} // двигай fill влево — полоска «заполняется»
```
