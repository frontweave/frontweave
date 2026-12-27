import { hasDependency, installedVersion } from '../../resolve.js';
import type { Problem } from '../problem.js';
import type { RemoteTarget, RuleContext } from '../targets.js';

const REACT_PACKAGES = ['react', 'react-dom'];

const majorOf = (version: string): string => version.split('.')[0] ?? '';

export const checkReactVersions = (target: RemoteTarget, context: RuleContext): Problem[] =>
	REACT_PACKAGES.flatMap((name): Problem[] => {
		if (!hasDependency(target.directory, name)) {
			return [];
		}
		const remoteVersion = installedVersion(target.directory, name);
		const shellVersion = installedVersion(context.shell.directory, name);
		if (remoteVersion === undefined || shellVersion === undefined) {
			return [];
		}
		if (majorOf(remoteVersion) === majorOf(shellVersion)) {
			return [];
		}
		return [
			{
				level: 'error',
				app: target.name,
				message: `${name} ${remoteVersion} is installed but the shell uses ${shellVersion}: the majors differ`,
				fix: `set ${name} to major ${majorOf(shellVersion)} in package.json of ${target.name}, then run "${context.installCommand}"`,
			},
		];
	});
