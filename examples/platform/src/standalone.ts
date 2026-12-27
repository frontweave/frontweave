/// <reference path="./css.d.ts" />
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import { mountRemoteApp, type RemoteApp } from 'mfe-flow/app';
import { createBrowserNavigator, interceptLinks } from 'mfe-flow/router';
import { createStore } from 'mfe-flow/store';
import { createSession } from './createSession';
import { toSession } from './toSession';
import type { Currency, NoProps, Platform, SessionController } from './types';

const DEMO_ACCOUNT = { username: 'emilys', password: 'emilyspass' };

const showError = (container: HTMLElement, error: unknown): void => {
	console.error(error);
	const alert = document.createElement('p');
	alert.setAttribute('role', 'alert');
	alert.textContent = 'Service indisponible';
	container.replaceChildren(alert);
};

const signIn = async (session: SessionController): Promise<void> => {
	await session.restore();
	if (session.state.get().status !== 'authenticated') {
		await session.login(DEMO_ACCOUNT);
	}
};

const createStatusNotifier = (): ((message: string) => void) => {
	const status = document.createElement('div');
	status.setAttribute('role', 'status');
	return (message) => {
		status.textContent = message;
		document.body.append(status);
	};
};

const createStandalonePlatform = (session: SessionController): Platform => ({
	session: toSession(session),
	currency: createStore<Currency>('EUR'),
	setBreadcrumbs: (items) => {
		document.title = items.map((item) => item.label).join(' / ');
	},
	notify: createStatusNotifier(),
});

export const mountStandalone = async (app: RemoteApp<NoProps>): Promise<void> => {
	const container = document.getElementById('root');
	if (container === null) {
		throw new Error('Missing #root element');
	}
	const session = createSession();
	try {
		await signIn(session);
	} catch (error) {
		showError(container, error);
		return;
	}
	const navigator = createBrowserNavigator();
	interceptLinks(navigator, document);
	mountRemoteApp<NoProps>({
		container,
		load: () => Promise.resolve(app),
		navigator,
		platform: createStandalonePlatform(session),
		props: {},
		onReady: () => undefined,
		onError: (error) => {
			showError(container, error);
		},
	});
};
