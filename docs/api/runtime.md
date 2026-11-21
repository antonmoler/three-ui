# Runtime API

`defineUI()` возвращает стабильный объект управления интерфейсом. Его можно экспортировать из UI-файла и вызывать из игровой логики без глобального store и без ручного `subscribe`.

<DemoFrame name="runtime-api" title="Текст, progress, variant и lifecycle из внешней логики" />

## Подключение

```ts
// ui.ts
import { defineUI } from '@three/ui/declarative';
import { layout } from './layout';

export const ui = defineUI(layout);
```

```ts
// scene.ts
await ui.mount({ renderer });

renderer.setAnimationLoop(() => {
    renderer.render(scene, camera);
    ui.render();
});

// При закрытии сцены или HMR:
ui.dispose();
```

После этого любой модуль может импортировать тот же handle:

```ts
import { ui } from './ui';

ui.setText('score', '1200');
ui.setVariant('sound', 'muted');
ui.setShaderProgress('health', 'fill', 0.72);
ui.animate('play-now', 'success');
```

## Методы

| Метод | Что делает |
| --- | --- |
| `show(id)` | Показывает узел и запускает его `enter` |
| `hide(id)` | Запускает `exit`, затем убирает узел из рендера |
| `activate(id)` | Включает ранее выключенное поддерево и его input |
| `deactivate(id)` | Сразу отключает input, проигрывает `exit`, затем выключает поддерево |
| `animate(id, name, options?)` | Запускает именованную GSAP-анимацию |
| `setText(id, text)` | Обновляет текст без пересоздания дерева |
| `setImage(id, image)` | Меняет картинку на URL, Texture или atlas-region |
| `setVariant(id, name)` | Мгновенно ставит заранее загруженный image variant |
| `playShader(id, name)` | Перезапускает локальную shader-анимацию |
| `pauseShader` / `resumeShader` / `stopShader` | Управляет воспроизведением shader effect |
| `setShaderProgress(id, name, value)` | Обновляет progress shader в диапазоне `0…1` |
| `onPress(id, handler)` | Подключает игровую логику отдельно от layout |
| `focus(id)` / `clearFocus()` | Управляет активным focusable-элементом |
| `keyDown(key)` | Передаёт клавишу из native wrapper или теста |
| `get(id)` | Возвращает runtime node и underlying Three.js Block |
| `dispose()` | Снимает listeners/observer, останавливает анимации и освобождает ресурсы UI |

`hide` подходит для обычной видимости. `deactivate` нужен модалкам и тяжёлым веткам: после exit они перестают участвовать в рендере, shader update и hit testing.

`dispose()` идемпотентен: его можно безопасно вызвать повторно. После него тот же runtime разрешено снова `mount()` на renderer; внешние обработчики, подключённые через `onPress`, следует зарегистрировать заново.

::: details Полная реализация демо

<<< ../examples/runtime-api.ts{ts:line-numbers}

:::

## Локальная логика компонента

Если состояние нужно только одному компоненту, его можно оставить в closure функции-компонента:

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

Это даёт React-подобную локальность, но не требует reconciler, подписки или повторного render компонента.
