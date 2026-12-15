# UI-атласы

Vite-плагин находит статические импорты изображений внутри папок компонентов и упаковывает их в WebP-атласы до `2048 × 2048`. В runtime элементы одной страницы используют общую Three.js texture и разные UV-регионы.

```ts
import { defineConfig } from 'vite';
import { uiAtlasPlugin } from '@antonmoler/three-ui/vite';

export default defineConfig({
    plugins: [
        uiAtlasPlugin({
            enabled: true,
            include: ['src/ui/components'],
            maxSize: 2048,
        }),
    ],
});
```

При `enabled: false` те же компоненты продолжают работать с отдельными изображениями. Атлас пересобирается при изменении хеша исходного изображения, а не после каждого изменения TypeScript-кода.
