import type { UINode } from '@antonmoler/three-ui/declarative';
import { DownloadPanel } from '../../examples/components/DownloadPanel.js';
import { Logo } from '../../examples/components/Logo.js';
import { MuteButton } from '../../examples/components/MuteButton.js';
import { StoryCard } from '../../examples/components/StoryCard.js';
import { TutorialCard } from '../../examples/components/TutorialCard.js';
import { UI } from '../../examples/components/UI.js';
import { mountDescriptorDemo } from './runtime.js';

const downloadPanel = DownloadPanel();
const downloadButton = downloadPanel.children?.find( child => child.id === 'download-button' );
if ( downloadButton ) downloadButton.events = {
	press: ( { target, ui } ) => {

		target.animate( 'click' );
		ui.activate( 'tutorial-card' );
		ui.activate( 'story-card' );

	},
};

const layout: UINode = UI( {
	children: [ Logo(), MuteButton(), downloadPanel, TutorialCard(), StoryCard() ],
} );

export const mountDemo = (container: HTMLElement): Promise<() => void> => mountDescriptorDemo( container, layout );
