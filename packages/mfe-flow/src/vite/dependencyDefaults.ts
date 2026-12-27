type Dependencies = Readonly<Record<string, string>>;

const DEDUPE_CANDIDATES: readonly string[] = [
	'react',
	'react-dom',
	'react-router',
	'vue',
	'vue-router',
	'svelte',
	'@angular/common',
	'@angular/compiler',
	'@angular/core',
	'@angular/forms',
	'@angular/platform-browser',
	'@angular/router',
	'rxjs',
	'tslib',
];

const dependsOn = (dependencies: Dependencies, name: string): boolean => Object.hasOwn(dependencies, name);

export const resolveShared = (dependencies: Dependencies, extra: readonly string[] = []): string[] => {
	const detected = dependsOn(dependencies, 'react') ? ['react', 'react-dom'] : [];
	return [...new Set([...detected, ...extra])];
};

export const resolveDedupe = (dependencies: Dependencies): string[] =>
	DEDUPE_CANDIDATES.filter((name) => dependsOn(dependencies, name));
