import { CliError } from '../errors.js';
import type { Dependencies } from '../resolve.js';

const KNOWN_VERSIONS: Readonly<Record<string, string>> = {
	'@analogjs/vite-plugin-angular': '3.2.1',
	'@angular/build': '22.3.2',
	'@angular/common': '22.3.4',
	'@angular/compiler': '22.3.4',
	'@angular/compiler-cli': '22.3.4',
	'@angular/core': '22.3.4',
	'@angular/platform-browser': '22.3.4',
	'@angular/router': '22.3.4',
	'@sveltejs/vite-plugin-svelte': '7.4.0',
	'@types/react': '19.3.4',
	'@types/react-dom': '19.3.0',
	'@vitejs/plugin-react': '6.4.0',
	'@vitejs/plugin-vue': '6.1.2',
	'mfe-flow': 'workspace:*',
	react: '19.3.1',
	'react-dom': '19.3.1',
	'react-router': '8.5.5',
	rxjs: '7.8.2',
	svelte: '5.63.0',
	'svelte-check': '4.8.2',
	tslib: '2.8.1',
	typescript: '7.1.2',
	vite: '8.4.6',
	vue: '3.5.48',
	'vue-router': '5.7.7',
	'vue-tsc': '3.4.5',
};

export const TYPESCRIPT_6 = { typescript: '6.0.3' };

export const resolveVersion = (name: string, sources: readonly Dependencies[]): string => {
	const declared = sources.map((source) => source[name]).find((version): version is string => version !== undefined);
	const version = declared ?? KNOWN_VERSIONS[name];
	if (version === undefined) {
		throw new CliError(`No version known for ${name}: declare it in the package.json of the shell or of a remote`);
	}
	return version;
};
