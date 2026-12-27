import { existsSync } from 'node:fs';
import { join } from 'node:path';

export type PackageManager = 'pnpm' | 'yarn' | 'bun' | 'npm';

const PACKAGE_MANAGER_FILES: readonly [string, PackageManager][] = [
	['pnpm-lock.yaml', 'pnpm'],
	['yarn.lock', 'yarn'],
	['bun.lock', 'bun'],
	['bun.lockb', 'bun'],
	['package-lock.json', 'npm'],
	['pnpm-workspace.yaml', 'pnpm'],
];

const EXEC_COMMANDS: Record<PackageManager, string> = {
	pnpm: 'pnpm exec',
	npm: 'npx',
	yarn: 'yarn',
	bun: 'bunx',
};

const PACKAGE_MANAGERS: readonly PackageManager[] = ['pnpm', 'yarn', 'bun', 'npm'];

export const detectPackageManager = (root: string): PackageManager => {
	const match = PACKAGE_MANAGER_FILES.find(([file]) => existsSync(join(root, file)));
	return match?.[1] ?? 'npm';
};

export const execCommand = (packageManager: PackageManager): string => EXEC_COMMANDS[packageManager];

export const packageManagerFromUserAgent = (userAgent: string | undefined): PackageManager => {
	const name = userAgent?.split('/')[0];
	return PACKAGE_MANAGERS.find((packageManager) => packageManager === name) ?? 'npm';
};
