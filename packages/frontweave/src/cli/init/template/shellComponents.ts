import type { GeneratedFile } from '../../add/template/types.js';
import { execCommand } from '../../packageManager.js';
import { APP_STYLES } from './shellStyles.js';
import { platformPackage } from './names.js';
import type { WorkspaceInput } from './types.js';

const renderApp = (input: WorkspaceInput): string => `import { NavigatorRouter } from 'frontweave/react-router';
import type { Navigator } from 'frontweave/router';
import type { Store } from 'frontweave/store';
import type { Platform, Theme } from '${platformPackage(input.name)}';
import AppRoutes from './AppRoutes';
import MainNavigation from './MainNavigation';
import ThemeButton from './ThemeButton';
import { title } from './title';
import styles from './App.module.css';

type AppProps = { navigator: Navigator; theme: Store<Theme>; platform: Platform };

const App = ({ navigator, theme, platform }: AppProps) => (
	<NavigatorRouter navigator={navigator}>
		<div className={styles.layout}>
			<header className={styles.header}>
				<span className={styles.brand}>{title}</span>
				<MainNavigation />
				<ThemeButton theme={theme} />
			</header>
			<main className={styles.main}>
				<AppRoutes navigator={navigator} platform={platform} />
			</main>
		</div>
	</NavigatorRouter>
);

export default App;
`;

const renderAppRoutes = (input: WorkspaceInput): string => `import { Route, Routes } from 'react-router';
import { RemoteAppView } from 'frontweave/react';
import type { Navigator } from 'frontweave/router';
import type { Platform } from '${platformPackage(input.name)}';
import HomePage from './HomePage';
import RemoteFailure from './RemoteFailure';
import { remotes, remoteList } from './remotes';

type AppRoutesProps = { navigator: Navigator; platform: Platform };

const AppRoutes = ({ navigator, platform }: AppRoutesProps) => (
	<Routes>
		<Route index element={<HomePage />} />
		{remoteList.map(({ name }) => (
			<Route
				key={name}
				path={\`/\${name}/*\`}
				element={
					<RemoteAppView
						remotes={remotes}
						remote={name}
						module="App"
						navigator={navigator}
						basePath={\`/\${name}\`}
						platform={platform}
						loading={<p>Loading</p>}
						error={RemoteFailure}
					/>
				}
			/>
		))}
		<Route path="*" element={<h1>Page not found</h1>} />
	</Routes>
);

export default AppRoutes;
`;

const MAIN_NAVIGATION = `import { NavLink } from 'react-router';
import styles from './App.module.css';
import { remoteList } from './remotes';

const MainNavigation = () => (
	<nav aria-label="Main" className={styles.nav}>
		<NavLink to="/" end className={styles.navLink}>
			Home
		</NavLink>
		{remoteList.map(({ name, title }) => (
			<NavLink key={name} to={\`/\${name}\`} className={styles.navLink}>
				{title}
			</NavLink>
		))}
	</nav>
);

export default MainNavigation;
`;

const renderThemeButton = (input: WorkspaceInput): string => `import { useStore } from 'frontweave/react';
import type { Store } from 'frontweave/store';
import type { Theme } from '${platformPackage(input.name)}';
import styles from './App.module.css';

type ThemeButtonProps = { theme: Store<Theme> };

const ThemeButton = ({ theme }: ThemeButtonProps) => {
	const current = useStore(theme);
	const next: Theme = current === 'light' ? 'dark' : 'light';

	return (
		<button type="button" className={styles.button} onClick={() => theme.set(next)}>
			{current === 'light' ? 'Dark theme' : 'Light theme'}
		</button>
	);
};

export default ThemeButton;
`;

const renderHomePage = (input: WorkspaceInput): string => `import { Link } from 'react-router';
import { remoteList } from './remotes';
import { title } from './title';

const HomePage = () => (
	<section>
		<h1>{title}</h1>
		{remoteList.length === 0 ? (
			<>
				<p>No remote yet. Create the first one, then restart the dev server:</p>
				<pre>
					<code>${execCommand(input.packageManager)} mfe add orders --vue</code>
				</pre>
			</>
		) : (
			<ul>
				{remoteList.map((remote) => (
					<li key={remote.name}>
						<Link to={\`/\${remote.name}\`}>{remote.title}</Link>
					</li>
				))}
			</ul>
		)}
	</section>
);

export default HomePage;
`;

const REMOTE_FAILURE = `import type { RemoteErrorProps } from 'frontweave/react';

const RemoteFailure = ({ retry }: RemoteErrorProps) => (
	<div role="alert">
		<p>This application is unavailable.</p>
		<button type="button" onClick={retry}>
			Retry
		</button>
	</div>
);

export default RemoteFailure;
`;

export const shellComponentFiles = (input: WorkspaceInput): GeneratedFile[] => [
	{ path: 'apps/shell/src/App.tsx', content: renderApp(input) },
	{ path: 'apps/shell/src/App.module.css', content: APP_STYLES },
	{ path: 'apps/shell/src/AppRoutes.tsx', content: renderAppRoutes(input) },
	{ path: 'apps/shell/src/MainNavigation.tsx', content: MAIN_NAVIGATION },
	{ path: 'apps/shell/src/ThemeButton.tsx', content: renderThemeButton(input) },
	{ path: 'apps/shell/src/HomePage.tsx', content: renderHomePage(input) },
	{ path: 'apps/shell/src/RemoteFailure.tsx', content: REMOTE_FAILURE },
];
