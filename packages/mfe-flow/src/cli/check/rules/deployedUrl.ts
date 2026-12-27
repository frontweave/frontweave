import { remoteUrlVariable } from '../../../config/index.js';
import { remoteEnvUrl } from '../../remoteUrls.js';
import type { ListedRemote } from '../../workspace.js';
import type { Problem } from '../problem.js';

export const checkDeployedUrl = ({ name, remote }: ListedRemote): Problem[] =>
	(remoteEnvUrl(name) ?? remote.url) === undefined
		? [
				{
					level: 'warning',
					app: name,
					message: 'no deployed url, so the shell cannot be built for production',
					fix: `set "url" for ${name} in mfe.json, or ${remoteUrlVariable(name)}`,
				},
			]
		: [];
