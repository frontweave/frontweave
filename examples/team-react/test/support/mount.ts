import type { Platform } from '@demo/platform';
import type { MountedApp } from 'frontweave/app';
import { createBrowserNavigator } from 'frontweave/router';
import type { BrowserNavigator } from 'frontweave/router';
import { vi } from 'vitest';
import app from '../../src/App';

const mounted: MountedApp<object>[] = [];
const navigators: BrowserNavigator[] = [];

export const mountTeam = async (platform: Platform, path: string) => {
	history.replaceState(null, '', path);
	const navigator = createBrowserNavigator();
	const element = document.body.appendChild(document.createElement('div'));
	const handle = await app.mount({ element, navigator, platform, props: {}, onError: vi.fn() });
	mounted.push(handle);
	navigators.push(navigator);
	const unmount = async () => {
		mounted.splice(mounted.indexOf(handle), 1);
		await handle.unmount();
		element.remove();
	};
	return { element, navigator, unmount };
};

export const unmountAll = async () => {
	for (const handle of mounted.splice(0)) {
		await handle.unmount();
	}
	for (const navigator of navigators.splice(0)) {
		navigator.destroy();
	}
	document.body.replaceChildren();
};
