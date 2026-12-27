import { parseConfig, type MfeConfig, type RemoteConfig } from '../../config/index.js';
import { CliError, errorMessage } from '../errors.js';

export const addRemoteEntry = (config: MfeConfig, name: string, remote: RemoteConfig): MfeConfig => {
	try {
		return parseConfig({ ...config, remotes: { ...config.remotes, [name]: remote } });
	} catch (error) {
		throw new CliError(errorMessage(error));
	}
};
