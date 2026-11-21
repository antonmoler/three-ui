import { ui } from '../ui.js';

export function showInitialUI(): void {

	ui.show( 'hud' );
	ui.show( 'download-panel' );
	ui.animate( 'download-button', 'enter' );

}
