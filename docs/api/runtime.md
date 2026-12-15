# Runtime API

`defineUI()` возвращает стабильный объект управления интерфейсом. Его можно экспортировать из UI-файла и вызывать из игровой логики без глобального store и без ручного `subscribe`.

<DemoFrame name="runtime-api" title="Текст, progress, variant и lifecycle из внешней логики" />

## Подключение

```ts
// ui.ts
import { defineUI } from '@antonmoler/three-ui/declarative';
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
| `setText(id, text)` | Обновляет текст без пересоздания дерева: строка или spans |
| `setStyle(id, patch)` | Меняет часть стиля узла и перекладывает его поддерево (размер по содержимому родителя тоже) |
| `setImage(id, image)` | Меняет картинку на URL, Texture или atlas-region |
| `setVariant(id, name)` | Мгновенно ставит заранее загруженный image variant |
| `playShader(id, name)` | Перезапускает локальную shader-анимацию |
| `pauseShader` / `resumeShader` / `stopShader` | Управляет воспроизведением shader effect |
| `setShaderProgress(id, name, value)` | Обновляет progress shader в диапазоне `0…1` |
| `playEffect(id)` / `stopEffect(id, clear?)` | Запускает и останавливает `Particles` |
| `onPress(id, handler)` | Подключает игровую логику отдельно от layout |
| `focus(id)` / `clearFocus()` | Управляет активным focusable-элементом |
| `keyDown(key)` | Передаёт клавишу из native wrapper или теста |
| `get(id)` | Возвращает runtime node и underlying Three.js Block |
| `element(id)` | Контроллер узла: `setPosition`, `moveTo`, `attachTo`, `resetPosition`, `timeline()`, `tapOn()`, `countTo()` |
| `timeline()` | Таймлайн по нескольким элементам: каждый шаг называет свой `id` |
| `idle({ delay, onIdle, onActivity? })` | Таймер бездействия: `onIdle` через `delay` секунд без ввода (подсказка, рука) |
| `activity()` | Сбрасывает таймеры бездействия, если ввод пришёл мимо UI-canvas |
| `setInputEnabled(enabled)` | Выключает и включает ввод UI: выключенный UI не перехватывает события canvas |
| `refreshLayout()` | Сразу перечитывает размер canvas и перекладывает UI |
| `viewport` | Текущий `{ w, h, s }`: размер canvas и масштаб design px |
| `dispose()` | Снимает listeners/observer, останавливает анимации и освобождает ресурсы UI |

## Позиция из кода и таймлайны

`element(id).setPosition(...)` / `moveTo(...)` / `attachTo(...)` ставят узел туда, куда сказал код, и он остаётся там через relayout и resize (absolute и flow-узлы одинаково). `resetPosition()` возвращает его туда, куда кладёт стиль.

```ts
const hand = ui.element('hand');
hand.timeline()
    .from({ x: '50%', y: '110%', space: 'viewport' })
    .together(t => t.toTarget('play', { duration: 0.45 }).animate('fadeIn')) // параллельно
    .attachTo({ target: 'play' })
    .loop()                      // всё ниже повторяется, intro выше — один раз
    .waitFor(0.6)
    .animate('tapDown')
    .animate('tapUp')
    .play();

// То же одной строкой: рука выезжает снизу и жмёт кнопку, кнопка проседает вместе с пальцем.
hand.tapOn('play', { selfAnchor: { x: 0.3, y: 0.1 }, targetPress: ['handDown', 'handUp'] });
```

Несколько элементов в такт — `ui.timeline()`, у каждого шага свой id:

```ts
ui.timeline()
    .show('card')
    .together(t => t.animate('title', 'pop').countTo('score', 12480, { duration: 1 }))
    .animate('cta', 'pulse')
    .play();

ui.element('score').countTo(500, { format: v => `${Math.round(v)} pts` }); // с того места, где остановился прошлый счёт
```

`together(build)` — шаги стартуют разом, следующий ждёт самый длинный (одна анимация на узел: вторая на том же узле прервёт первую). `loop()` — intro + бесконечный хвост; `repeat()` — повтор всего.

`hide` подходит для обычной видимости. `deactivate` нужен модалкам и тяжёлым веткам: после exit они перестают участвовать в рендере, shader update и hit testing.

`dispose()` идемпотентен: его можно безопасно вызвать повторно. После него тот же runtime разрешено снова `mount()` на renderer; внешние обработчики, подключённые через `onPress`, следует зарегистрировать заново.

::: details Полная реализация демо

<<< ../examples/runtime-api.ts{ts:line-numbers}

:::

## Бездействие

Туториал-рука, которая появляется, если игрок завис:

```ts
let tapping: UITimeline | undefined;
const hint = ui.idle({
    delay: 4,
    onIdle: () => { tapping = ui.element('hand').tapOn('play'); },
    onActivity: () => { tapping?.stop(); ui.hide('hand'); },
});

hint.stop();   // на end card подсказка больше не нужна
hint.start();  // снова следить
```

Активностью считается любой ввод в UI-canvas. Если игра принимает ввод где-то ещё, вызывайте `ui.activity()`.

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
