import { CliError } from '../errors.js';

export const FRAMEWORKS = ['react', 'vue', 'svelte', 'angular'] as const;

export type Framework = (typeof FRAMEWORKS)[number];

export const requireFramework = (selected: readonly Framework[]): Framework => {
	const [first, ...rest] = selected;
	if (first === undefined || rest.length > 0) {
		throw new CliError(`Choose exactly one framework: ${FRAMEWORKS.map((framework) => `--${framework}`).join(' ')}`);
	}
	return first;
};
