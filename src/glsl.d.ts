/** Lets TypeScript understand GLSL files loaded as source strings by Vite. */
declare module '*.glsl?raw' {
	const source: string;
	export default source;
}
