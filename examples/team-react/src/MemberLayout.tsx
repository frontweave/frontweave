import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { usePlatform } from 'mfe-flow/react';
import ResourceBoundary from './ResourceBoundary';
import styles from './TeamApp.module.css';
import { memberName, readSavedMember } from './member';
import { useMemberQuery } from './teamApi';

type MemberLayoutProps = { id: string };

const MemberLayout = ({ id }: MemberLayoutProps) => {
	const platform = usePlatform();
	const { state } = useLocation();
	const [savedMember] = useState(() => readSavedMember(state));
	const isSavedMemberShown = savedMember !== undefined && String(savedMember.id) === id;
	const query = useMemberQuery(id, { skip: isSavedMemberShown });
	const resource = isSavedMemberShown ? { ...query, currentData: savedMember } : query;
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
