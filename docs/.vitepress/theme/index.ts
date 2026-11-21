import DefaultTheme from 'vitepress/theme-without-fonts';
import DemoFrame from './components/DemoFrame.vue';
import DemoGallery from './components/DemoGallery.vue';
import LiveDemo from './components/LiveDemo.vue';
import './custom.css';

export default {
	extends: DefaultTheme,
	enhanceApp({ app }) {

	app.component( 'DemoFrame', DemoFrame );
	app.component( 'DemoGallery', DemoGallery );
	app.component( 'LiveDemo', LiveDemo );

	},
};
