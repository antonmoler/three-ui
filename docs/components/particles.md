# Particles

`Particles` — эмиттер частиц внутри UI: конфетти на победе, искры вокруг награды, снег. Все частицы одного узла рисуются одним instanced mesh, без отдельного объекта на частицу.

<DemoFrame name="particles" title="Конфетти и искры" />

## Реализация

<<< ../examples/particles.ts{ts:line-numbers}

## Подключение

Компонент опциональный: зарегистрируйте его один раз до `defineUI`.

```ts
import { registerParticles } from '@antonmoler/three-ui/declarative';

registerParticles();
```

## Узел

```ts
{
    type: 'Particles', id: 'confetti',
    style: { position: 'absolute', width: '100%', height: '100%', zIndex: 30 },
    particles: {
        capacity: 90, rate: 360, lifetime: [1.8, 3.2], size: [8, 13], aspectRatio: [1.3, 2],
        velocityX: [-110, 110], velocityY: [-140, 30], accelerationY: -260,
        angularVelocity: [-8, 8], swayAmplitude: [8, 26], swaySpeed: [2, 5],
        colors: ['#f69ddc', '#a987ff', '#62d6ff'], spawn: 'top',
    },
}
```

Бокс узла — область, где частицы рождаются (`spawn`) и живут. Число в настройке — фиксированное значение, пара `[min, max]` — случайное из диапазона для каждой частицы. Скорости и ускорения в design px в секунду, ось y направлена вверх: отрицательная скорость — вниз.

| Поле | По умолчанию | Назначение |
| --- | --- | --- |
| `capacity` | `128` | Сколько частиц живёт одновременно |
| `rate` | `20` | Частиц в секунду, пока эмиттер играет |
| `autoplay` | `false` | Начать сразу после mount |
| `lifetime` | `[4, 7]` | Время жизни, с |
| `size`, `aspectRatio` | `[8, 14]`, `[0.5, 1.3]` | Ширина и отношение высоты к ширине |
| `velocityX`, `velocityY` | `[-30, 30]`, `[-180, -90]` | Начальная скорость |
| `accelerationX`, `accelerationY` | `0`, `-90` | Постоянное ускорение (гравитация, ветер) |
| `rotation`, `angularVelocity` | `[0, 2π]`, `[-4, 4]` | Поворот и его скорость, рад |
| `swayAmplitude`, `swaySpeed` | `0`, `0` | Покачивание по горизонтали |
| `colors` | | Случайный цвет из списка |
| `spawn` | `'top'` | Где рождаются: `top`, `bottom`, `center`, `area` |
| `onSpawn`, `onUpdate` | | Свои правила для новой и для каждой живой частицы |
| `renderer` | | Свой визуал (спрайты, атлас, модели) вместо прямоугольников |

## Управление

```ts
ui.playEffect('confetti');                                  // эмиттер включён
gsap.delayedCall(0.25, () => ui.stopEffect('confetti'));    // короткий залп
ui.stopEffect('confetti', true);                            // сразу убрать и живые частицы
```

Без `clear` уже вылетевшие частицы доживают своё. `overflow: 'hidden'` предков частицы обрезает, а `groupOpacity` на них не действует: гасите залп через `stopEffect`.
