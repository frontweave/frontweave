import { existsSync } from 'node:fs';
import { join } from 'node:path';

const APP_FILES = ['./src/App.tsx', './src/App.ts', './src/App.jsx', './src/App.js'] as const;

export const resolveExposes = (directory: string, exposes: Record<string, string> | undefined): Record<string, string> => {
	if (exposes !== undefined) {
		return exposes;
	}
	const appFile = APP_FILES.find((file) => existsSync(join(directory, file)));
	if (appFile === undefined) {
		throw new Error(
			`mfeRemote: no App component to expose in ${directory}: create src/App.tsx (or App.ts, App.jsx, App.js), or set "exposes" for this remote in mfe.json`,
		);
	}
	return { './App': appFile };
};
