# Text

`Text` — опциональный MSDF-компонент. Шрифт регистрируется отдельно, поэтому проекты без текста не получают text backend в bundle.

<DemoFrame name="typography" title="Typography Gallery" />

## Реализация

<<< ../examples/typography.ts{ts:line-numbers}

## Регистрация шрифта

```ts
import { registerMSDFText } from '@antonmoler/three-ui/declarative/msdf';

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
| `textStrokeExpand` | `3` | Запас поля под толстую обводку (texel атласа) |
| `textBoxEdge` | `'cap'` | Выравнивать по капсу, а не по line box |
| `textFit` | `'shrink'` | Ужать под бокс (длинный перевод, длинное слово) |
| `backgroundColor`, `backgroundOpacity` | `'#000'`, `0.5` | Плашка под текстом; без `backgroundColor` её нет |

## Размер по содержимому

Text без `width`/`height` берёт размер своих строк плюс padding: ширина самой длинной строки (переносов нет, кроме `\n`), высота строк. С `maxWidth` или заданной шириной текст переносится по словам и растёт вниз. Размер пересчитывается при `setText` и смене `fontSize`.

```ts
// Плашка ровно под надпись.
{ type: 'Text', text: '+250 coins', style: { fontFamily: 'hud', fontSize: 20, padding: 10, backgroundColor: '#ffcf70', borderRadius: 12 } }

// Подсказка: не шире 260, дальше переносится.
{ type: 'Text', text: hint, style: { fontFamily: 'hud', fontSize: 18, maxWidth: 260 } }
```

Внутри контейнера с `alignItems: 'stretch'` Text без ширины растянется на его ширину: заверните его или задайте другое выравнивание.

## Ужать под бокс

`textFit: 'shrink'` уменьшает шрифт, пока текст не влезет в свой бокс (длинный перевод, длинное слово): разрыв слова посреди считается «не влезло». `'grow'` увеличивает до заполнения, `'auto'` — в обе стороны. Нужен заданный размер бокса.

```ts
{ type: 'Text', text: t('collect_all_stars'), style: { width: 240, height: 60, fontSize: 26, textFit: 'shrink' } }
```

## Центр по капсу

У большинства шрифтов над заглавными больше места, чем под baseline, поэтому текст, отцентрованный по line box, выглядит ниже центра. `textBoxEdge: 'cap'` ставит по `justifyContent` сами заглавные (метрики берутся из `H` шрифта): при `center` их середина в центре, при `flex-start` верх капса касается верха, при `flex-end` baseline — низа. Как CSS `text-box-edge: cap`.

```ts
{ type: 'Text', text: 'PLAY', style: { height: 64, justifyContent: 'center', textBoxEdge: 'cap' } }
```

## Цветные куски (spans)

`text` принимает массив кусков, у каждого может быть свой стиль поверх стиля Text: `color`, `fontSize`, `fontWeight`, `letterSpacing`, `textStrokeWidth`, `textStrokeColor`, `textStrokeExpand`. Раскладываются одной строкой и переносятся вместе. `opacity` и анимации прозрачности действуют на все куски сразу.

```ts
{
    type: 'Text', id: 'hint',
    text: [{ text: 'TAP ' }, { text: 'HERE', style: { color: '#ffd93b', fontSize: 30 } }],
    style: { fontFamily: 'hud', fontSize: 24, color: '#ffffff' },
}

ui.setText('hint', [{ text: '3', style: { color: '#ff4d4d' } }, { text: ' MOVES LEFT' }]);
ui.setText('hint', 'DONE'); // снова обычный текст
```

## Динамическое обновление

```ts
ui.setText('score', '12 480');
```

Для playable ads стоит генерировать atlas только с реально используемыми символами через `characters` в конфигурации Vite. Готовый JSON-шрифт без `characters` и `scan` берётся целиком. Шрифты с обратной намоткой контуров (поле выходит вывернутым — глифы рисуются плашками) генератор находит и переворачивает сам.

## Тесты без Vite

В `bun test` импорт `virtual:three-ui-font/<name>` разрешить некому. `@antonmoler/three-ui/testing` подставляет stub-шрифт (весь печатный ASCII, атлас грузить не надо):

```ts
// tests/setup.ts (bunfig.toml: [test] preload = ["./tests/setup.ts"])
import { mock } from 'bun:test';
import { stubVirtualFonts } from '@antonmoler/three-ui/testing';

stubVirtualFonts(mock.module, ['hud']);
```
