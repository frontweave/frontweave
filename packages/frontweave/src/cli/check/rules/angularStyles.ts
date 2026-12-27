import { hasDependency } from '../../resolve.js';
import type { Problem } from '../problem.js';
import type { RemoteTarget } from '../targets.js';
import { viteConfigSource } from '../viteConfigSource.js';

const EXTERNALIZE_STYLES_OFF = /externalizeStyles:\s*false/;

export const checkAngularStyles = (target: RemoteTarget): Problem[] => {
	if (!hasDependency(target.directory, '@angular/core')) {
		return [];
	}
	const source = viteConfigSource(target.directory);
	if (source === undefined || EXTERNALIZE_STYLES_OFF.test(source)) {
		return [];
	}
	return [
		{
			level: 'error',
			app: target.name,
			message: 'angular() in vite.config does not set externalizeStyles: false',
			fix: 'pass { externalizeStyles: false } to angular() in vite.config.ts',
		},
	];
};
