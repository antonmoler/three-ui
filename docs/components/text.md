# Text

`Text` — опциональный MSDF-компонент. Шрифт регистрируется отдельно, поэтому проекты без текста не получают text backend в bundle.

<DemoFrame name="typography" title="Typography Gallery" />

## Реализация

<<< ../examples/typography.ts{ts:line-numbers}

## Регистрация шрифта

```ts
import { registerMSDFText } from '@three/ui/declarative/msdf';

registerMSDFText({
    ui: {
        family: '/fonts/ui-msdf.json',
        texture: '/fonts/ui-msdf.png',
    },
});
```

## Стили

| Свойство | Пример | Назначение |
| --- | --- | --- |
| `fontFamily` | `'ui'` | Имя зарегистрированного MSDF-шрифта |
| `fontSize` | `24` | Размер в design px |
| `fontWeight` | `700`, `'bold'` | Визуальная толщина MSDF-глифов |
| `color` | `'#ffffff'` | Цвет текста |
| `textAlign` | `'left'`, `'center'`, `'right'` | Горизонтальное выравнивание |
| `letterSpacing` | `2` | Расстояние между символами |
| `textStrokeWidth` | `1.5` | Толщина outline |
| `textStrokeColor` | `'#000000'` | Цвет outline |

## Динамическое обновление

```ts
ui.setText('score', '12 480');
```

Для playable ads стоит генерировать atlas только с реально используемыми символами через `characters` в конфигурации Vite.
