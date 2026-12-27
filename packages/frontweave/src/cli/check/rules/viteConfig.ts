import type { Problem } from '../problem.js';
import type { AppTarget } from '../targets.js';
import { viteConfigSource } from '../viteConfigSource.js';

export const checkViteConfig = (target: AppTarget): Problem[] => {
	const source = viteConfigSource(target.directory);
	const call = target.role === 'shell' ? 'mfeHost' : 'mfeRemote';
	if (source === undefined) {
		return [
			{
				level: 'error',
				app: target.name,
				message: 'no vite config found in the app folder',
				fix: `create vite.config.ts that adds ${call}() from 'frontweave/vite' to its plugins`,
			},
		];
	}
	if (source.includes(`${call}(`)) {
		return [];
	}
	return [
		{
			level: 'error',
			app: target.name,
			message: `vite config does not call ${call}()`,
			fix: `add ${call}() from 'frontweave/vite' to the plugins of vite.config.ts`,
		},
	];
};
