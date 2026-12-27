import type { Session } from '@demo/platform';
import { NavLink } from 'react-router';
import { remoteEntries } from './remotes';

type MainNavigationProps = { session: Session };

const MainNavigation = ({ session }: MainNavigationProps) => (
	<nav className="ui-tabs" aria-label="Principale">
		<NavLink to="/" end>
			Accueil
		</NavLink>
		{remoteEntries
			.filter(({ permission }) => permission === undefined || session.hasAccess(permission))
			.map(({ name, label }) => (
				<NavLink key={name} to={`/${name}`}>
					{label}
				</NavLink>
			))}
	</nav>
);

export default MainNavigation;
