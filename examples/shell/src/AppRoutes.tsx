import { Route, Routes } from 'react-router';
import { RemoteAppView } from 'mfe-flow/react';
import type { Navigator } from 'mfe-flow/router';
import { remoteEntries, remotes } from './remotes';

type AppRoutesProps = { navigator: Navigator; userName: string };

const AppRoutes = ({ navigator, userName }: AppRoutesProps) => (
	<Routes>
		<Route index element={<h2>Accueil</h2>} />
		{remoteEntries.map(({ name }) => (
			<Route
				key={name}
				path={`/${name}/*`}
				element={
					<RemoteAppView
						remotes={remotes}
						remote={name}
						module="App"
						navigator={navigator}
						basePath={`/${name}`}
						props={{ userName }}
					/>
				}
			/>
		))}
		<Route path="*" element={<h2>Page introuvable</h2>} />
	</Routes>
);

export default AppRoutes;
