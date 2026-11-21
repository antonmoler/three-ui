# Button

`Button` — интерактивный mesh-компонент. Он участвует в responsive layout, поддерживает изображения и variants, GSAP-анимации, pointer/keyboard events и shader stack.

<DemoFrame name="button-lab" title="Button Lab" />

В лаборатории собраны обычная кнопка, hover + shine, атомарные press/release, image button, variants и неинтерактивное состояние.

::: details Код Button Lab

<<< ../examples/button-lab.ts{ts:line-numbers}

:::

## Один Button

<DemoFrame name="button" title="Interactive Button" />

Попробуйте навести курсор и нажать кнопку.

## Реализация

Код ниже является тем же файлом, который запускается внутри preview.

<<< ../examples/button.ts{ts:line-numbers}

## Внешняя логика

Если обработчик не должен находиться внутри компонента:

```ts
ui.onPress('cta', () => {
    ui.animate('cta', 'click');
    openStore();
});
```

## Стабильный быстрый клик

Для feedback на pointer-down и pointer-up используйте отдельные `press` и `release`. Runtime завершает эту пару атомарно, поэтому быстрые повторные клики не оставляют промежуточный scale.

```ts
animation: {
    press: { to: { scale: 0.9 }, duration: 0.08 },
    release: { to: { scale: 1.08 }, duration: 0.1 },
}
```
