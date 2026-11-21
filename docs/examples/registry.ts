export interface DemoEntry {
	id: string;
	title: string;
	description: string;
	category: 'Основы' | 'Layout' | 'Components' | 'Runtime' | '3D' | 'Recipes';
}

/** Single source of truth for the documentation demo navigation. */
export const demos: readonly DemoEntry[] = [
	{
		id: 'basic-layout',
		title: 'Basic layout',
		description: 'Responsive-вёрстка и enter-анимация',
		category: 'Основы',
	},
	{
		id: 'block-gallery',
		title: 'Block Gallery',
		description: 'Размеры, фон, границы и вложенность',
		category: 'Основы',
	},
	{
		id: 'flex-layout',
		title: 'Flex Layout',
		description: 'Direction, justifyContent и alignItems',
		category: 'Layout',
	},
	{
		id: 'grid',
		title: 'Grid',
		description: 'Сетка компонентов и управление фокусом',
		category: 'Layout',
	},
	{
		id: 'grid-lab',
		title: 'Grid Performance',
		description: '60 интерактивных элементов в одной сетке',
		category: 'Layout',
	},
	{
		id: 'typography',
		title: 'Typography',
		description: 'Размеры, вес, outline и выравнивание',
		category: 'Components',
	},
	{
		id: 'button',
		title: 'Button',
		description: 'Интерактивная кнопка и pointer-события',
		category: 'Components',
	},
	{
		id: 'image-gallery',
		title: 'Image Gallery',
		description: 'Fit, aspect ratio, opacity и variants',
		category: 'Components',
	},
	{
		id: 'button-lab',
		title: 'Button Lab',
		description: 'Состояния, быстрые клики и изображения',
		category: 'Components',
	},
	{
		id: 'animation-lab',
		title: 'Animation Lab',
		description: 'Enter, transforms, easing и replay',
		category: 'Components',
	},
	{
		id: 'shader-lab',
		title: 'Shader Lab',
		description: 'Встроенные и кастомные GLSL-эффекты',
		category: 'Components',
	},
	{
		id: 'runtime-api',
		title: 'Runtime API',
		description: 'Show, text, progress и variants из логики',
		category: 'Runtime',
	},
	{
		id: 'modal-lab',
		title: 'Modal lifecycle',
		description: 'Activate, modal input и полная деактивация',
		category: 'Runtime',
	},
	{
		id: 'world-ui',
		title: 'World UI',
		description: 'Mesh-интерфейс внутри Three.js-сцены',
		category: '3D',
	},
	{
		id: 'playable-hud',
		title: 'Playable HUD',
		description: 'Готовый responsive UI из production-компонентов',
		category: 'Recipes',
	},
];

export const demoCategories = [ 'Основы', 'Layout', 'Components', 'Runtime', '3D', 'Recipes' ] as const;
