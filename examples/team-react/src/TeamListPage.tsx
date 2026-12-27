import { useCallback, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { fetchMembers } from '@demo/platform';
import ResourceBoundary from './ResourceBoundary';
import styles from './TeamApp.module.css';
import { memberName } from './member';
import { useTeam } from './TeamContext';
import { useResource } from './useResource';

const PAGE_SIZE = 10;
const PAGE_PATTERN = /^[1-9]\d*$/;

const parsePage = (value: string | null): number => (value !== null && PAGE_PATTERN.test(value) ? Number(value) : 1);

const TeamListPage = () => {
	const { platform } = useTeam();
	const [searchParams] = useSearchParams();
	const page = parsePage(searchParams.get('page'));
	const load = useCallback(
		(signal: AbortSignal) =>
			fetchMembers(platform.session, { limit: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE }, signal),
		[platform.session, page],
	);
	const resource = useResource(String(page), load);

	useEffect(() => platform.setBreadcrumbs([{ label: 'Équipe' }]), [platform]);

	return (
		<>
			<h2 className={styles.title}>Équipe</h2>
			<ResourceBoundary resource={resource}>
				{({ users, total }) => (
					<>
						<ul>
							{users.map((member) => (
								<li key={member.id}>
									<Link to={`/${member.id}`}>{memberName(member)}</Link>
								</li>
							))}
						</ul>
						<p className="ui-actions">
							{page > 1 && <Link to={`/?page=${page - 1}`}>Page précédente</Link>}
							{page * PAGE_SIZE < total && <Link to={`/?page=${page + 1}`}>Page suivante</Link>}
						</p>
					</>
				)}
			</ResourceBoundary>
		</>
	);
};

export default TeamListPage;
