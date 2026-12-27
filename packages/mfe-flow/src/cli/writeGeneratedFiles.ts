import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';
import type { GeneratedFile } from './add/template/types.js';

export const writeGeneratedFiles = async (
	root: string,
	folder: string,
	files: readonly GeneratedFile[],
): Promise<string[]> => {
	const created: string[] = [];
	for (const file of files) {
		const target = join(root, folder, file.path);
		await mkdir(dirname(target), { recursive: true });
		await writeFile(target, file.content);
		created.push(posix.join(folder, file.path));
	}
	return created;
};
