/** A style's background shaders, as the core's BackgroundShader stack. */
import { Color } from 'three';
import type { BackgroundShader, BackgroundShaderPlayback } from '../../components/core/MeshUIComponent.js';
import type { UIResolvedSize, UIShader } from '../types.js';

export function shaderPlayback(shader: UIShader): BackgroundShaderPlayback {

	const autoplay = shader.playback?.autoplay ?? true;
	const duration = shader.playback?.duration;
	if ( duration !== undefined && duration <= 0 ) throw new RangeError( 'Shader playback duration must be positive' );
	return {
		name: shader.name,
		autoplay,
		loop: shader.playback?.loop ?? autoplay,
		...( duration !== undefined ? { duration } : {} ),
		active: autoplay,
		paused: false,
		elapsed: 0,
	};

}

export function backgroundShader(shader: UIShader, getSize: () => UIResolvedSize): BackgroundShader {

	if ( shader.type === 'shine' ) {

		return {
			type: 'shine',
			playback: shaderPlayback( shader ),
			color: new Color( shader.color ?? 0xffffff ),
			opacity: Math.min( 1, Math.max( 0, shader.opacity ?? 0.65 ) ),
			width: Math.max( 0.001, shader.width ?? 0.16 ),
			angle: Math.min( 80, Math.max( -80, shader.angle ?? 20 ) ),
			speed: Math.max( 0.001, shader.speed ?? 0.7 ),
		};

	}
	if ( shader.type === 'blink' ) {

		return {
			type: 'blink',
			playback: shaderPlayback( shader ),
			color: new Color( shader.color ?? 0xffffff ),
			opacity: Math.min( 1, Math.max( 0, shader.opacity ?? 0.25 ) ),
			speed: Math.max( 0.001, shader.speed ?? 1 ),
		};

	}
	if ( shader.type === 'progress' ) {

		return {
			type: 'progress',
			playback: shaderPlayback( shader ),
			value: Math.min( 1, Math.max( 0, shader.value ?? 0 ) ),
			direction: shader.direction ?? 'horizontal',
			color: new Color( shader.color ?? 0xffffff ),
			opacity: Math.min( 1, Math.max( 0, shader.opacity ?? 1 ) ),
		};

	}

	const uniforms = Object.fromEntries( Object.entries( shader.uniforms ?? {} ).map( ( [ name, value ] ) => [ name, { value } ] ) );
	return {
		type: 'custom',
		playback: shaderPlayback( shader ),
		fragment: shader.fragment,
		uniforms,
		...( shader.update ? { update: time => shader.update!( { time, size: getSize(), uniforms } ) } : {} ),
	};

}

export function backgroundShaderStack(shader: UIShader | readonly UIShader[], getSize: () => UIResolvedSize): BackgroundShader[] {

	return ( Array.isArray( shader ) ? shader : [ shader ] ).map( item => backgroundShader( item, getSize ) );

}
