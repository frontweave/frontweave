import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { declaredExposes } from '../exposes.js';
import type { Problem } from '../problem.js';
import type { RemoteTarget } from '../targets.js';

const missingAppFile = (target: RemoteTarget): Problem => ({
	level: 'error',
	app: target.name,
	message: 'no App file found in src (App.tsx, App.ts, App.jsx or App.js) and no exposes in mfe.json',
	fix: `create src/App.ts or set exposes for ${target.name} in mfe.json`,
});

export const checkExposedFiles = (target: RemoteTarget): Problem[] => {
	const exposes = declaredExposes(target.directory, target.remote);
	if (exposes === undefined) {
		return [missingAppFile(target)];
	}
	return Object.entries(exposes)
		.filter(([, file]) => !existsSync(join(target.directory, file)))
		.map(([expose, file]): Problem => ({
			level: 'error',
			app: target.name,
			message: `${expose} points to ${file}, which does not exist`,
			fix: `create ${file} or correct exposes for ${target.name} in mfe.json`,
		}));
};
