---
layout: home

hero:
  name: '@three/ui'
  tagline: Декларативный responsive mesh-интерфейс для Three.js
  image:
    src: /kuromi.png
    alt: '@three/ui — Kuromi'
  actions:
    - theme: brand
      text: Начать
      link: /guide/getting-started
    - theme: alt
      text: Посмотреть Button
      link: /components/button

features:
  - icon: 🧩
    title: Декларативный
    details: Panel, Button, Image и Text описываются типизированным деревом с children.
  - icon: 📐
    title: Responsive
    details: Проценты, flex, grid, абсолютное позиционирование и автоматический resize.
  - icon: ✨
    title: Анимированный
    details: GSAP-анимации объявляются рядом с компонентом и запускаются из любой логики.
  - icon: 🎮
    title: Интерактивный
    details: Общий pointer dispatcher, touch и keyboard navigation без сотен DOM-listeners.
  - icon: 🎨
    title: Расширяемый
    details: Встроенные и кастомные GLSL-шейдеры, variants и собственные компоненты.
  - icon: 📦
    title: Оптимизированный
    details: Tree-shaking, WebP-атласы и генерация только нужных MSDF-глифов.
---

<DemoFrame name="basic-layout" title="Responsive layout + enter animation" />

## Один UI — одно дерево

```ts
const ui = defineUI({
    type: 'Panel',
    style: { width: '100%', height: '100%' },
    children: [Logo(), MuteButton(), DownloadPanel()],
});

await ui.mount({ renderer });
```
