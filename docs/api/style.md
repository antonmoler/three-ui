# Style API

Стиль задаётся внутри узла и похож на React Native: layout-поля находятся рядом с компонентом, числа означают масштабируемые design pixels, проценты считаются от родителя.

## Размер и положение

| Поле | Значения | Назначение |
| --- | --- | --- |
| `width`, `height` | `number \| "N%"` | Размер компонента |
| `aspectRatio` | `number` | Вычисляет отсутствующую сторону |
| `margin`, `padding`, `gap` | `number \| "N%"` | Внешний, внутренний и межэлементный отступ. `gap` работает и во flex (между соседями по `flexDirection`, процент — от главной оси контейнера), и в grid |
| `position` | `relative \| absolute` | Участие во flow родителя |
| `left`, `right`, `top`, `bottom` | `number \| "N%"` | Привязка absolute-компонента |
| `x`, `y` | `number \| "N%"` | Дополнительное смещение |

## Flex и Grid

| Поле | Значения |
| --- | --- |
| `display` | `flex \| grid` |
| `gridTemplateColumns` | Количество равных колонок |
| `flexDirection` | `row`, `row-reverse`, `column`, `column-reverse` |
| `justifyContent` | `flex-start`, `flex-end`, `center`, `space-between`, `space-around`, `space-evenly` |
| `alignItems` | `flex-start`, `flex-end`, `center`, `stretch` |

## Изображение и поверхность

| Поле | Назначение |
| --- | --- |
| `backgroundColor`, `opacity` | Цвет и прозрачность фона/картинки |
| `imageFit` | `stretch`, `contain` или `cover` |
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

TypeScript показывает эти описания прямо в autocomplete: используй `UINode` для layout и props-типы для функций-компонентов.
