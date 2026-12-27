import { useStore } from 'frontweave/react';
import { NavigatorRouter } from 'frontweave/react-router';
import type { Navigator } from 'frontweave/router';
import { Toaster } from '@/components/ui/sonner';
import AppRoutes from './AppRoutes';
import Breadcrumbs from './Breadcrumbs';
import Header from './Header';
import LoginPage from './LoginPage';
import MainNavigation from './MainNavigation';
import type { Shell } from './createShell';

type AppProps = { shell: Shell; navigator: Navigator };

const App = ({ shell, navigator }: AppProps) => {
	const state = useStore(shell.controller.state);

	return (
		<NavigatorRouter navigator={navigator}>
			<div className="mx-auto max-w-5xl">
				{state.status === 'loading' && <p>Chargement de la session</p>}
				{state.status === 'anonymous' && <LoginPage controller={shell.controller} />}
				{state.status === 'authenticated' && (
					<>
						<Header user={state.user} currency={shell.currency} onLogout={() => shell.controller.logout()} />
						<MainNavigation session={shell.session} />
						<Breadcrumbs trails={shell.breadcrumbs} />
						<AppRoutes
							navigator={navigator}
							platform={shell.platform}
							widgetPlatform={shell.widgetPlatform}
							userId={state.user.id}
						/>
					</>
				)}
				<Toaster />
			</div>
		</NavigatorRouter>
	);
};

export default App;
