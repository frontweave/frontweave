import { readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const examplesDirectory = fileURLToPath(new URL('../../../examples', import.meta.url));
const apps = ['shell', 'orders-vue', 'stock-svelte', 'billing-angular', 'team-react'];
const sourceExtensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.vue', '.svelte', '.css', '.html'];
const ignoredDirectories = ['node_modules', 'dist', '.mf', '.__mf__temp', '.angular', '.svelte-kit'];
const importPattern = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|\bsrc=)['"]([^'"]+)['"]/g;

const sourceFiles = (directory: string): string[] =>
	readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) {
			return ignoredDirectories.includes(entry.name) ? [] : sourceFiles(path);
		}
		return sourceExtensions.includes(extname(entry.name)) ? [path] : [];
	});

const reachesAnotherApp = (app: string, file: string, specifier: string) => {
	const others = apps.filter((other) => other !== app);
	if (!specifier.startsWith('.')) {
		return others.some((other) => specifier === `@demo/${other}` || specifier.startsWith(`@demo/${other}/`));
	}
	const [target] = relative(examplesDirectory, resolve(dirname(file), specifier)).split(sep);
	return others.includes(target ?? '');
};

describe('demo app independence', () => {
	it.each(apps)('%s imports nothing from the folder of another app', (app) => {
		const files = sourceFiles(join(examplesDirectory, app));
		expect(files).not.toHaveLength(0);

		const violations = files.flatMap((file) =>
			[...readFileSync(file, 'utf8').matchAll(importPattern)]
				.map((match) => match[1] ?? '')
				.filter((specifier) => reachesAnotherApp(app, file, specifier))
				.map((specifier) => `${relative(examplesDirectory, file)} imports ${specifier}`),
		);

		expect(violations).toEqual([]);
	});
});
