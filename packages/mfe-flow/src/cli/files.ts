import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const listFiles = (directory: string, extensions: readonly string[]): string[] => {
	if (!existsSync(directory)) {
		return [];
	}
	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) {
			return listFiles(path, extensions);
		}
		return extensions.some((extension) => entry.name.endsWith(extension)) ? [path] : [];
	});
};
