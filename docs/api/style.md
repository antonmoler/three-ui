# Style API

Стиль задаётся внутри узла и похож на React Native: layout-поля находятся рядом с компонентом, числа означают масштабируемые design pixels, проценты считаются от родителя.

## Размер и положение

| Поле | Значения | Назначение |
| --- | --- | --- |
| `width`, `height` | `number \| "N%"` | Размер компонента. Не задан — по содержимому: Text по своим строкам (переносит по `maxWidth`), Panel по flow-детям (с `gap`, margin и padding), картинка по своему размеру, пустая Panel — 1×1 |
| `aspectRatio` | `number` | Вычисляет отсутствующую сторону |
| `margin`, `padding`, `gap` | `number \| "N%"` | Внешний, внутренний и межэлементный отступ. `gap` работает и во flex (между соседями по `flexDirection`, процент — от главной оси контейнера), и в grid |
| `marginTop`, `marginRight`, `marginBottom`, `marginLeft` | `number \| "N%"` | Отступ одной стороны поверх `margin`. Процент: top/bottom — от высоты viewport, left/right — от ширины |
| `paddingTop`, `paddingRight`, `paddingBottom`, `paddingLeft` | `number \| "N%"` | Внутренний отступ одной стороны поверх `padding`. Неравный padding сдвигает контент от центра |
| `position` | `relative \| absolute` | Участие во flow родителя |
| `left`, `right`, `top`, `bottom` | `number \| "N%"` | Привязка absolute-компонента |
| `x`, `y` | `number \| "N%"` | Дополнительное смещение |

## Flex и Grid

| Поле | Значения |
| --- | --- |
| `display` | `flex \| grid` |
| `gridTemplateColumns` | Количество равных колонок |
| `flexDirection` | `row`, `row-reverse`, `column`, `column-reverse` |
| `flexGrow` | `number`: доля свободного места по главной оси родителя, прибавляемая к своему размеру |
| `flexWrap` | `nowrap` (по умолчанию) или `wrap`: не влезающие по главной оси дети уходят на следующие строки, `gap` между ними; см. [Flex](../guide/flex.md) |
| `overflow` | `visible` (по умолчанию) или `hidden`: дети (текст, картинки, тени, частицы) обрезаются по контентной области (внутри padding, прямоугольно, без учёта `borderRadius`); тап по обрезанному мимо |
| `justifyContent` | `flex-start`, `flex-end`, `center`, `space-between`, `space-around`, `space-evenly` |
| `alignItems` | `flex-start`, `flex-end`, `center`, `stretch` (дети без своего размера поперёк растягиваются на контентную область минус свои margin) |

## Изображение и поверхность

| Поле | Назначение |
| --- | --- |
| `backgroundColor`, `opacity` | Цвет и прозрачность фона/картинки. `backgroundColor` без `opacity` рисуется непрозрачным. У `Text` `opacity` — прозрачность букв; фона нет, пока не задан `backgroundColor` |
| `backgroundOpacity` | Прозрачность одного фона, умножается на `opacity` (и в анимациях `opacity`) |
| `imageFit` | `stretch`, `contain` или `cover` |
| `imageSlice`, `imageSliceScale` | 9-slice: отступы углов в пикселях картинки (`[top, right, bottom, left]` или одно число) и их масштаб (design px на пиксель картинки). Углы не тянутся, края тянутся в одну сторону, середина в обе |
| `shadowColor`, `shadowOpacity`, `shadowRadius`, `shadowSpread`, `shadowOffset` | Мягкая тень под узлом, или glow (без offset, яркий цвет). Скругление берёт из `borderRadius`, гаснет вместе с `opacity` узла. Включается любым `shadow*` ключом |
| `borderColor`, `borderOpacity` | Цвет и прозрачность границы |
| `borderRadius`, `borderWidth` | Радиус и ширина границы в design pixels |

## Текст

| Поле | Назначение |
| --- | --- |
| `fontFamily` | Имя зарегистрированного MSDF-шрифта |
| `fontSize` | Размер в design pixels |
| `fontWeight` | `normal`, `bold` или `100…900` |
| `color` | Цвет glyph |
| `textAlign` | Горизонтальное выравнивание |
| `letterSpacing` | Межбуквенный интервал |
| `textStrokeWidth`, `textStrokeColor` | MSDF-обводка текста |
| `textStrokeExpand` | Запас поля для толстой обводки, в texel атласа (2–4): без него толстая обводка срезается плоско |
| `textFit` | `none`, `shrink` (уменьшать, пока не влезет), `grow` (увеличивать, пока заполняет), `auto`. Слово, разорванное посреди, считается «не влезло» |
| `textBoxEdge` | `line` (по умолчанию) или `cap`: `justifyContent` ставит по капсу, а не по line box — центрированный текст выглядит по центру |

```ts
{
    type: 'Text',
    text: '75%',
    style: {
        width: '100%',
        height: 32,
        fontFamily: 'hud',
        fontSize: 24,
        fontWeight: 800,
        color: '#ffffff',
        textAlign: 'center',
        textStrokeWidth: 1.5,
        textStrokeColor: '#000000',
    },
}
```

## Вне стиля

`hitSlop` — свойство узла (как в React Native), не стиля: насколько за краями тап ещё попадает в узел, design px. Одно число или `{ top, right, bottom, left }`.

```ts
{ type: 'Button', id: 'close', hitSlop: 16, style: { width: 32, height: 32 } }
```

`opacity` у Panel — прозрачность её фона, детям она не передаётся. Чтобы погасить узел вместе со всем содержимым (фоны, картинки, рамки, текст, тени), используй `groupOpacity`: вложенные группы перемножаются, анимируется как `groupOpacity` в `animation`. На тапы не влияет — погашенная группа всё ещё нажимается, прячь её через `hide`.

```ts
{ type: 'Panel', id: 'card', style: { groupOpacity: 0 }, animation: { enter: { to: { groupOpacity: 1 }, duration: 0.3 } } }
```

TypeScript показывает эти описания прямо в autocomplete: используй `UINode` для layout и props-типы для функций-компонентов.
