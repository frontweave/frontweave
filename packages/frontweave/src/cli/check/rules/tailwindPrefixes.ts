import { hasDependency } from '../../resolve.js';
import { prefixesIn, stylesheetsOf } from '../tailwind.js';
import type { Problem } from '../problem.js';
import type { RemoteTarget } from '../targets.js';

export const checkTailwindPrefixes = (targets: readonly RemoteTarget[]): Problem[] => {
	const owners = new Map<string, string>();
	return targets.flatMap((target): Problem[] => {
		if (!hasDependency(target.directory, 'tailwindcss')) {
			return [];
		}
		const prefixes = [...new Set(stylesheetsOf(target).flatMap(({ text }) => prefixesIn(text)))];
		return prefixes.flatMap((prefix): Problem[] => {
			const owner = owners.get(prefix);
			if (owner === undefined) {
				owners.set(prefix, target.name);
				return [];
			}
			return [
				{
					level: 'error',
					app: target.name,
					message: `prefix(${prefix}) is already used by ${owner}`,
					fix: `give ${target.name} a prefix that no other remote uses`,
				},
			];
		});
	});
};
