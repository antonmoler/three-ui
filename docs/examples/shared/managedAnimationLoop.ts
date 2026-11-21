import type { WebGLRenderer } from 'three';

const visibilityMessage = 'three-ui-demo-visibility';

/** Pauses a documentation renderer while its tab or parent iframe is not visible. */
export function createManagedAnimationLoop(
	renderer: WebGLRenderer,
	render: XRFrameRequestCallback,
): () => void {

	let parentVisible = true;
	let running = false;
	const sync = (): void => {

		const shouldRun = !document.hidden && parentVisible;
		if ( shouldRun === running ) return;
		running = shouldRun;
		renderer.setAnimationLoop( shouldRun ? render : null );

	};
	const handleMessage = (event: MessageEvent): void => {

		const data = event.data as { type?: string; visible?: boolean } | null;
		if ( data?.type !== visibilityMessage || typeof data.visible !== 'boolean' ) return;
		parentVisible = data.visible;
		sync();

	};
	document.addEventListener( 'visibilitychange', sync );
	window.addEventListener( 'message', handleMessage );
	sync();

	return () => {

		document.removeEventListener( 'visibilitychange', sync );
		window.removeEventListener( 'message', handleMessage );
		running = false;
		renderer.setAnimationLoop( null );

	};

}
