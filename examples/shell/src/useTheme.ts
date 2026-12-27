import { useEffect, useState } from 'react';

export const accents = ['neutral', 'blue', 'rose'] as const;

export type Accent = (typeof accents)[number];

const THEME_STORAGE_KEY = 'frontweave:theme';
const ACCENT_STORAGE_KEY = 'frontweave:accent';

export const toAccent = (value: string | null): Accent | undefined => accents.find((accent) => accent === value);

const readAccent = (): Accent => toAccent(localStorage.getItem(ACCENT_STORAGE_KEY)) ?? 'neutral';

const readDark = (): boolean => localStorage.getItem(THEME_STORAGE_KEY) === 'dark';

const applyTheme = (dark: boolean, accent: Accent): void => {
	document.documentElement.dataset.theme = dark ? 'dark' : 'light';
	document.documentElement.dataset.accent = accent;
};

export const restoreTheme = (): void => applyTheme(readDark(), readAccent());

export const useTheme = () => {
	const [dark, setDark] = useState(readDark);
	const [accent, setAccent] = useState<Accent>(readAccent);

	useEffect(() => {
		applyTheme(dark, accent);
		localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light');
		localStorage.setItem(ACCENT_STORAGE_KEY, accent);
	}, [dark, accent]);

	return {
		dark,
		toggleDark: () => setDark((value) => !value),
		accent,
		selectAccent: setAccent,
	};
};
