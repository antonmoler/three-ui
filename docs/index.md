---
layout: home

hero:
  name: '@antonmoler/three-ui'
  tagline: Декларативный responsive mesh-интерфейс для Three.js
  image:
    src: /kuromi.png
    alt: '@antonmoler/three-ui — Kuromi'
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
    details: Panel, Button, Image, Text и Particles описываются типизированным деревом с children.
  - icon: 📐
    title: Responsive
    details: Проценты, flex с grow и wrap, размер по содержимому, grid, обрезка, breakpoints и автоматический resize.
  - icon: ✨
    title: Анимированный
    details: GSAP-анимации рядом с компонентом, таймлайны, счётчики, туториал-рука и прозрачность целых групп.
  - icon: 🎮
    title: Интерактивный
    details: Общий pointer dispatcher, touch и keyboard navigation без сотен DOM-listeners.
  - icon: 🎨
    title: Расширяемый
    details: Шейдеры, тени и glow, 9-slice, rich text, частицы и собственные компоненты.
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
