import { CliError } from './errors.js';
import type { CliIo } from './io.js';

export const reportCliErrors = async (io: CliIo, action: () => Promise<number>): Promise<number> => {
	try {
		return await action();
	} catch (error) {
		if (error instanceof CliError) {
			io.error(error.message);
			return 1;
		}
		throw error;
	}
};
