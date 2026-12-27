import { useCallback, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { fetchMember, type Member } from '@demo/platform';
import ResourceBoundary from './ResourceBoundary';
import styles from './TeamApp.module.css';
import { memberName, readSavedMember } from './member';
import { useTeam } from './TeamContext';
import { useResource } from './useResource';

type MemberLayoutProps = { id: string };

const MemberLayout = ({ id }: MemberLayoutProps) => {
	const { platform } = useTeam();
	const { state } = useLocation();
	const [savedMember] = useState(() => readSavedMember(state));
	const load = useCallback(
		(signal: AbortSignal): Promise<Member> =>
			savedMember !== undefined && String(savedMember.id) === id
				? Promise.resolve(savedMember)
				: fetchMember(platform.session, id, signal),
		[platform.session, id, savedMember],
	);
	const resource = useResource(id, load);
	const canEdit = platform.session.hasAccess('team.write');

	return (
		<ResourceBoundary resource={resource}>
			{(member) => (
				<>
					<h2 className={styles.title}>{memberName(member)}</h2>
					{member === savedMember && <p role="status">Modifications enregistrées</p>}
					<p className="ui-actions">
						<Link to="/">Toute l'équipe</Link>
						{canEdit && <Link to={`/${id}/edit`}>Modifier</Link>}
					</p>
					<nav className="ui-tabs" aria-label="Onglets">
						<NavLink to={`/${id}`} end>
							Profil
						</NavLink>
						<NavLink to={`/${id}/orders`}>Commandes</NavLink>
					</nav>
					<Outlet context={member} />
				</>
			)}
		</ResourceBoundary>
	);
};

export default MemberLayout;
