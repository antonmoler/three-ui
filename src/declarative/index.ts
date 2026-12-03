import { UIRoot } from './UIRoot.js';
import type { Scene } from 'three';
import type { UIMountOptions, UINode } from './types.js';

/** Creates a low-level UI tree without mounting it. Prefer `defineUI` for complete apps. */
export function createUI(descriptor: UINode): UIRoot {

	return new UIRoot( descriptor );

}

/** Creates and mounts a descriptor tree in one line. Animations stay caller-controlled. */
export async function mountUI(scene: Scene, descriptor: UINode, options: UIMountOptions): Promise<UIRoot> {

	return new UIRoot( descriptor ).mount( scene, options );

}

export { UIRoot } from './UIRoot.js';
export { UIRuntime, defineUI } from './UIRuntime.js';
export type { UIRuntimeMountOptions } from './UIRuntime.js';
export { UIElementController, UIElementTimeline, UIIdleController, UITimeline } from './UIElementController.js';
export type {
	UIIdleOptions,
	UICountOptions,
	UIMoveOptions,
	UITapOptions,
	UIPointPosition,
	UIPosition,
	UIPositionValue,
	UITargetPosition,
} from './UIElementController.js';
export { UIState, createUIState, state } from './UIState.js';
export type {
	UIBinding,
	UIBooleanState,
	UIStateListener,
	UIStateShape,
	UIStateSubscribeOptions,
	UIStateValue,
} from './UIState.js';
export { GsapUIAnimationDriver } from './gsapDriver.js';
export { UIInstancedParticleRenderer, UIParticleSystem, registerParticles } from './ParticleSystem.js';
export { registerUIComponent } from './registry.js';
export type {
	MountedUI,
	UIAnimation,
	UIAnchor,
	UIAnchorPoint,
	UIAnchorValue,
	UIAnimationDriver,
	UIAnimationContext,
	UIAnimationPhase,
	UIAnimationPlaybackOptions,
	UIAnimations,
	UIAnimationState,
	UIAtlasImage,
	UIComponentFactory,
	UIComponentFrame,
	UIComponentLifecycle,
	UIComponentType,
	UIDeclarativeStyle,
	UIResponsiveStyles,
	UIFontDefinition,
	UIFontResource,
	UIFontWeight,
	UITextAlign,
	UIText,
	UITextSpan,
	UITextSpanStyle,
	UIElement,
	UIEventController,
	UIEvents,
	UIInteractionEvent,
	UIKeyboardEvent,
	UIKey,
	UIMountOptions,
	UINode,
	UIRuntimeNode,
	UIImage,
	UIParticle,
	UIParticleFrame,
	UIParticleOptions,
	UIParticleRange,
	UIParticleRenderer,
	UIParticleRendererFactory,
	UIParticleSpawnContext,
	UIShader,
	UIShaderPlayback,
	UIShaderUniformValue,
	UIShineShader,
	UIBlinkShader,
	UICustomShader,
	UICustomShaderFrame,
	UIViewport,
} from './types.js';
