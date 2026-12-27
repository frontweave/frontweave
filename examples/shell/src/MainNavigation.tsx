import type { Session } from '@demo/platform';
import { NavLink } from 'react-router';
import { cn } from '@/lib/utils';
import { remoteEntries } from './remotes';

type MainNavigationProps = { session: Session };

const linkClassName = ({ isActive }: { isActive: boolean }): string =>
	cn(
		'border-b-2 px-1 py-2 no-underline',
		isActive ? 'border-primary font-semibold text-primary' : 'border-transparent text-muted-foreground',
	);

const MainNavigation = ({ session }: MainNavigationProps) => (
	<nav aria-label="Principale" className="my-3 flex gap-3 border-b border-border">
		<NavLink to="/" end className={linkClassName}>
			Accueil
		</NavLink>
		{remoteEntries
			.filter(({ permission }) => permission === undefined || session.hasAccess(permission))
			.map(({ name, label }) => (
				<NavLink key={name} to={`/${name}`} className={linkClassName}>
					{label}
				</NavLink>
			))}
	</nav>
);

export default MainNavigation;
