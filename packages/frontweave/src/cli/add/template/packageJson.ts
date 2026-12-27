import { renderJson } from '../../json.js';
import type { Dependencies } from '../../resolve.js';
import { resolveVersion } from '../versions.js';
import type { FrameworkTemplate, TemplateInput } from './types.js';

export const packageNameOf = (specifier: string): string => {
	const segments = specifier.split('/');
	return specifier.startsWith('@') ? segments.slice(0, 2).join('/') : (segments[0] ?? specifier);
};

export const versionsOf = (names: readonly string[], sources: readonly Dependencies[]): Record<string, string> =>
	Object.fromEntries(
		[...new Set(names)].sort().map((name): [string, string] => [name, resolveVersion(name, sources)]),
	);

export const renderPackageJson = (
	input: TemplateInput,
	template: FrameworkTemplate,
	sources: readonly Dependencies[],
): string => {
	const standalone = input.standalone === undefined ? [] : [packageNameOf(input.standalone)];
	return renderJson({
		name: input.packageName,
		version: '0.0.0',
		private: true,
		type: 'module',
		scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview', ...template.scripts },
		dependencies: versionsOf([...template.dependencies, ...standalone], sources),
		devDependencies: { ...versionsOf(template.devDependencies, sources), ...template.pinnedVersions },
	});
};
