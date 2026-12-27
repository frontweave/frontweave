import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, type NavLinkRenderProps } from 'react-router';
import { usePlatform } from 'frontweave/react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import ResourceBoundary from './ResourceBoundary';
import styles from './TeamApp.module.css';
import { memberName, readSavedMember } from './member';
import { useMemberQuery } from './teamApi';

type MemberLayoutProps = { id: string };

const tabClassName = ({ isActive }: NavLinkRenderProps): string =>
	buttonVariants({ variant: isActive ? 'secondary' : 'ghost' });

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
					{member === savedMember && <Badge role="status">Modifications enregistrées</Badge>}
					<div className="team:flex team:flex-wrap team:gap-2">
						<Button asChild variant="outline">
							<Link to="/">Toute l'équipe</Link>
						</Button>
						{canEdit && (
							<Button asChild>
								<Link to={`/${id}/edit`}>Modifier</Link>
							</Button>
						)}
					</div>
					<nav className="team:flex team:gap-2" aria-label="Onglets">
						<NavLink to={`/${id}`} end className={tabClassName}>
							Profil
						</NavLink>
						<NavLink to={`/${id}/orders`} className={tabClassName}>
							Commandes
						</NavLink>
					</nav>
					<Outlet context={member} />
				</>
			)}
		</ResourceBoundary>
	);
};

export default MemberLayout;
