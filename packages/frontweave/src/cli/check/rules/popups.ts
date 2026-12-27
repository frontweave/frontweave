import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { listFiles } from '../../files.js';
import { hasDependency } from '../../resolve.js';
import type { Problem } from '../problem.js';
import type { RemoteTarget } from '../targets.js';

const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.vue', '.svelte'];
const PORTAL_HOOK = 'usePortalContainer';

type PopupLibrary = { packages: readonly string[]; wrapper: string; imports: string };

const POPUP_LIBRARIES: readonly PopupLibrary[] = [
	{
		packages: ['radix-ui', '@radix-ui/react-dialog'],
		wrapper: '<Portal.Provider container={usePortalContainer()}>',
		imports: "import { Portal } from 'radix-ui'; import { usePortalContainer } from 'frontweave/react';",
	},
	{
		packages: ['reka-ui'],
		wrapper: '<ConfigProvider :teleport-to="usePortalContainer()">',
		imports: "import { ConfigProvider } from 'reka-ui'; import { usePortalContainer } from 'frontweave/vue';",
	},
];

const sourceMentionsHook = (target: RemoteTarget): boolean =>
	listFiles(join(target.directory, 'src'), SOURCE_EXTENSIONS).some((path) =>
		readFileSync(path, 'utf8').includes(PORTAL_HOOK),
	);

export const checkPopups = (target: RemoteTarget): Problem[] => {
	const library = POPUP_LIBRARIES.find(({ packages }) =>
		packages.some((name) => hasDependency(target.directory, name)),
	);
	if (library === undefined || sourceMentionsHook(target)) {
		return [];
	}
	return [
		{
			level: 'warning',
			app: target.name,
			message: `popups of ${library.packages.join(' or ')} may render outside the remote container: ${PORTAL_HOOK} is not used`,
			fix: `wrap the root component in ${library.wrapper} and add: ${library.imports}`,
		},
	];
};
