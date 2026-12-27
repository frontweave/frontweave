import '@demo/platform/tokens.css';
import '@demo/platform/base.css';
import '@demo/platform/ui.css';
import './tailwind.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createSession } from '@demo/platform';
import { createBrowserNavigator, interceptLinks } from 'frontweave/router';
import App from './App';
import { createShell } from './createShell';
import { restoreTheme } from './useTheme';

const container = document.getElementById('root');
if (container === null) {
	throw new Error('Missing #root element');
}

restoreTheme();

const browserNavigator = createBrowserNavigator();
interceptLinks(browserNavigator, document);

const controller = createSession();
const shell = createShell(controller, browserNavigator);

controller.restore().catch((failure: unknown) => {
	console.error(failure);
});

createRoot(container).render(
	<StrictMode>
		<App shell={shell} navigator={browserNavigator} />
	</StrictMode>,
);
