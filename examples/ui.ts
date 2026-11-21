import { defineUI } from '../src/declarative/index.js';
import { DownloadPanel, HoverShaderButton, Logo, MuteButton, ProgressBars, SelectionModal, StoryCard, TutorialCard, UI } from './components/index.js';
import { registerExampleFonts } from './fonts.js';

registerExampleFonts();

/** One stable UI instance that can be imported by any example-logic module. */
export const ui = defineUI(
	UI( {
		children: [
			Logo(),
			MuteButton(),
			DownloadPanel(),
			TutorialCard(),
			StoryCard(),
			HoverShaderButton(),
			SelectionModal(),
			ProgressBars(),
		],
	} ),
);
