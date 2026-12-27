import { renderTitleModule } from '../../add/template/common.js';
import type { GeneratedFile } from '../../add/template/types.js';
import { platformPackage } from './names.js';
import type { WorkspaceInput } from './types.js';

const MAIN = "import('./bootstrap');\n";

const MFE_FLOW_TYPES = "import 'mfe-flow/client';\n";

const REMOTES = `import remoteDefinitions, { remoteList } from 'virtual:mfe-flow/remotes';
import { createRemotes } from 'mfe-flow/runtime';

export const remotes = createRemotes(remoteDefinitions);
export { remoteList };
`;

const renderBootstrap = (input: WorkspaceInput): string => `import '${platformPackage(input.name)}/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserNavigator, interceptLinks } from 'mfe-flow/router';
import { createTheme, type Platform } from '${platformPackage(input.name)}';
import App from './App';

const container = document.getElementById('root');
if (container === null) {
	throw new Error('Missing #root element');
}

const browserNavigator = createBrowserNavigator();
interceptLinks(browserNavigator, document);
const theme = createTheme();
const platform: Platform = { theme };

createRoot(container).render(
	<StrictMode>
		<App navigator={browserNavigator} theme={theme} platform={platform} />
	</StrictMode>,
);
`;

export const shellSourceFiles = (input: WorkspaceInput): GeneratedFile[] => [
	{ path: 'apps/shell/src/main.tsx', content: MAIN },
	{ path: 'apps/shell/src/mfe-flow.d.ts', content: MFE_FLOW_TYPES },
	{ path: 'apps/shell/src/title.ts', content: renderTitleModule(input.title) },
	{ path: 'apps/shell/src/remotes.ts', content: REMOTES },
	{ path: 'apps/shell/src/bootstrap.tsx', content: renderBootstrap(input) },
];
