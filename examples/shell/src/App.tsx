import { useState } from 'react';
import { Link } from 'react-router';
import { NavigatorRouter } from 'mfe-flow/react-router';
import type { Navigator } from 'mfe-flow/router';
import AppRoutes from './AppRoutes';
import Shortcuts from './Shortcuts';
import { remoteEntries } from './remotes';

type AppProps = { navigator: Navigator };

const App = ({ navigator }: AppProps) => {
	const [userName, setUserName] = useState('Antsa');

	return (
		<NavigatorRouter navigator={navigator}>
			<h1>mfe-flow multi-framework</h1>
			<label htmlFor="user-name">Utilisateur</label>
			<input id="user-name" value={userName} onChange={(event) => setUserName(event.target.value)} />
			<nav>
				<Link to="/">Accueil</Link>
				{remoteEntries.map(({ name, label }) => (
					<Link key={name} to={`/${name}`}>
						{label}
					</Link>
				))}
			</nav>
			<Shortcuts />
			<AppRoutes navigator={navigator} userName={userName} />
		</NavigatorRouter>
	);
};

export default App;
