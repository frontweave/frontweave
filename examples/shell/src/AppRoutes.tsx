import { Route, Routes } from 'react-router';
import { RemoteAppView } from 'frontweave/react';
import type { Navigator } from 'frontweave/router';
import type { Platform } from '@demo/platform';
import HomePage from './HomePage';
import { remoteEntries, remotes } from './remotes';

type AppRoutesProps = { navigator: Navigator; platform: Platform; widgetPlatform: Platform; userId: number };

const AppRoutes = ({ navigator, platform, widgetPlatform, userId }: AppRoutesProps) => (
	<Routes>
		<Route index element={<HomePage navigator={navigator} platform={widgetPlatform} />} />
		{remoteEntries.map(({ name }) => (
			<Route
				key={name}
				path={`/${name}/*`}
				element={
					<RemoteAppView
						key={userId}
						remotes={remotes}
						remote={name}
						module="App"
						navigator={navigator}
						basePath={`/${name}`}
						platform={platform}
					/>
				}
			/>
		))}
		<Route path="*" element={<h2>Page introuvable</h2>} />
	</Routes>
);

export default AppRoutes;
