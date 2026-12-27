import { Route, Routes } from 'react-router';
import { RemoteAppView } from 'mfe-flow/react';
import type { Navigator } from 'mfe-flow/router';
import type { PlatformProps } from '@demo/platform';
import HomePage from './HomePage';
import { remoteEntries, remotes } from './remotes';

type AppRoutesProps = { navigator: Navigator; props: PlatformProps; userId: number };

const AppRoutes = ({ navigator, props, userId }: AppRoutesProps) => (
	<Routes>
		<Route index element={<HomePage />} />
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
						props={props}
					/>
				}
			/>
		))}
		<Route path="*" element={<h2>Page introuvable</h2>} />
	</Routes>
);

export default AppRoutes;
