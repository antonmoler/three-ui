import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitepress';

const source = (path: string): string => fileURLToPath( new URL( `../../src/${ path }`, import.meta.url ) );
const github = process.env.GITHUB_REPOSITORY ? `https://github.com/${ process.env.GITHUB_REPOSITORY }` : undefined;
const docsSidebar = [
	{
		text: 'Начало',
		items: [
			{ text: 'Установка', link: '/guide/getting-started' },
			{ text: 'Вёрстка и Grid', link: '/guide/layout' },
			{ text: 'Flex layout', link: '/guide/flex' },
			{ text: 'Анимации и события', link: '/guide/animations-and-events' },
		],
	},
	{
		text: 'Возможности',
		items: [
			{ text: 'Шейдеры', link: '/guide/shaders' },
			{ text: 'Атласы', link: '/guide/atlases' },
			{ text: 'MSDF-шрифты', link: '/guide/fonts' },
		],
	},
	{
		text: 'Компоненты',
		items: [
			{ text: 'Block / Panel', link: '/components/block' },
			{ text: 'Button', link: '/components/button' },
			{ text: 'Image', link: '/components/image' },
			{ text: 'Text', link: '/components/text' },
			{ text: 'Particles', link: '/components/particles' },
		],
	},
	{
		text: 'Runtime',
		items: [
			{ text: 'Управление UI из логики', link: '/api/runtime' },
			{ text: 'Дерево и события', link: '/api/tree' },
			{ text: 'Style API', link: '/api/style' },
		],
	},
	{
		text: 'Рецепты',
		items: [
			{ text: 'Полный playable HUD', link: '/recipes/playable-hud' },
		],
	},
];

export default defineConfig( {
	title: '@antonmoler/three-ui',
	description: '@antonmoler/three-ui — declarative, responsive mesh-based UI for Three.js',
	base: process.env.DOCS_BASE || '/',
	lastUpdated: true,
	markdown: { lineNumbers: true },
	head: [
		[ 'meta', { name: 'theme-color', content: '#1b1b1f' } ],
	],
	themeConfig: {
		logo: { src: '/kuromi.png', alt: '@antonmoler/three-ui — Kuromi' },
		nav: [
			{ text: 'Demo', link: '/demos/' },
			{ text: 'Руководство', link: '/guide/getting-started' },
			{ text: 'Компоненты', link: '/components/button' },
			{ text: 'API', link: '/api/runtime' },
			...( github ? [ { text: 'GitHub', link: github } ] : [] ),
		],
		sidebar: {
			'/guide/': docsSidebar,
			'/components/': docsSidebar,
			'/api/': docsSidebar,
			'/recipes/': docsSidebar,
		},
		search: { provider: 'local' },
		outline: { level: [ 2, 3 ], label: 'На странице' },
		docFooter: { prev: 'Назад', next: 'Дальше' },
		lastUpdated: { text: 'Обновлено' },
	},
	vite: {
		resolve: {
			alias: [
				{ find: '@antonmoler/three-ui/text/msdf', replacement: source( 'text/msdf/index.ts' ) },
				{ find: '@antonmoler/three-ui/declarative/msdf', replacement: source( 'declarative/msdf/index.ts' ) },
				{ find: '@antonmoler/three-ui/declarative', replacement: source( 'declarative/index.ts' ) },
				{ find: '@antonmoler/three-ui/widgets', replacement: source( 'widgets/index.ts' ) },
				{ find: '@antonmoler/three-ui/style', replacement: source( 'style/index.ts' ) },
				{ find: '@antonmoler/three-ui', replacement: source( 'index.ts' ) },
			],
		},
	},
} );
