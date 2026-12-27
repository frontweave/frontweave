import { mountRemoteApp } from 'mfe-flow/app';
import { createBrowserNavigator, interceptLinks } from 'mfe-flow/router';
import App from './App';

const container = document.getElementById('root');
if (container === null) {
	throw new Error('Missing #root element');
}

const browserNavigator = createBrowserNavigator();
interceptLinks(browserNavigator, document);

mountRemoteApp({
	container,
	load: async () => App,
	navigator: browserNavigator,
	props: { userName: 'Autonome' },
	onReady: () => undefined,
	onError: (error) => console.error(error),
});
