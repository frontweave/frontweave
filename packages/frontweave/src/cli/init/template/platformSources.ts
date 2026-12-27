import type { GeneratedFile } from '../../add/template/types.js';
import type { WorkspaceInput } from './types.js';

const PLATFORM_TYPES = `import type { ReadableStore } from 'frontweave/store';
import type mfe from '../../../mfe.json';

export type Theme = 'light' | 'dark';

export type Platform = { theme: ReadableStore<Theme> };

export type NoProps = Record<string, never>;

type WorkspaceRemotes = { [Name in keyof typeof mfe.remotes]: { App: NoProps } };

declare global {
	namespace Frontweave {
		interface Register {
			platform: Platform;
			remotes: WorkspaceRemotes;
		}
	}
}
`;

const PLATFORM_INDEX = `export type { NoProps, Platform, Theme } from './types';
export { createTheme } from './theme';
`;

const PLATFORM_STANDALONE = `/// <reference path="./css.d.ts" />
import './styles.css';
import { mountStandalone as mountStandaloneApp, type RemoteApp } from 'frontweave/app';
import { createTheme } from './theme';
import type { NoProps } from './types';

export const mountStandalone = (app: RemoteApp<NoProps>): void => {
	mountStandaloneApp<NoProps>(app, { platform: { theme: createTheme() } });
};
`;

const CSS_DECLARATIONS = "declare module '*.css';\n";

const renderTheme = (input: WorkspaceInput): string => `import { createStore, type Store } from 'frontweave/store';
import type { Theme } from './types';

const STORAGE_KEY = '${input.name}:theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

const isTheme = (value: string | null): value is Theme => value === 'light' || value === 'dark';

const savedTheme = (): Theme | undefined => {
	const value = localStorage.getItem(STORAGE_KEY);
	return isTheme(value) ? value : undefined;
};

const systemTheme = (): Theme => (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light');

const applyTheme = (theme: Theme): void => {
	document.documentElement.dataset.theme = theme;
};

export const createTheme = (): Store<Theme> => {
	const theme = createStore<Theme>(savedTheme() ?? systemTheme());
	applyTheme(theme.get());
	theme.subscribe(() => {
		applyTheme(theme.get());
		localStorage.setItem(STORAGE_KEY, theme.get());
	});
	return theme;
};
`;

export const platformSourceFiles = (input: WorkspaceInput): GeneratedFile[] => [
	{ path: 'packages/platform/src/types.ts', content: PLATFORM_TYPES },
	{ path: 'packages/platform/src/theme.ts', content: renderTheme(input) },
	{ path: 'packages/platform/src/index.ts', content: PLATFORM_INDEX },
	{ path: 'packages/platform/src/standalone.ts', content: PLATFORM_STANDALONE },
	{ path: 'packages/platform/src/css.d.ts', content: CSS_DECLARATIONS },
];
