import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserNavigator, interceptLinks } from 'mfe-flow/router';
import App from './App';
import './styles.css';

const container = document.getElementById('root');
if (container === null) {
	throw new Error('Missing #root element');
}

const browserNavigator = createBrowserNavigator();
interceptLinks(browserNavigator, document);

createRoot(container).render(
	<StrictMode>
		<App navigator={browserNavigator} />
	</StrictMode>,
);
