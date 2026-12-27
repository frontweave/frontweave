import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { usePlatform } from 'frontweave/react';
import { Button } from '@/components/ui/button';
import ResourceBoundary from './ResourceBoundary';
import styles from './TeamApp.module.css';
import { memberName } from './member';
import { useMembersQuery } from './teamApi';

const PAGE_SIZE = 10;
const PAGE_PATTERN = /^[1-9]\d*$/;

const parsePage = (value: string | null): number => (value !== null && PAGE_PATTERN.test(value) ? Number(value) : 1);

const TeamListPage = () => {
	const platform = usePlatform();
	const [searchParams] = useSearchParams();
	const page = parsePage(searchParams.get('page'));
	const members = useMembersQuery({ limit: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE });

	useEffect(() => platform.setBreadcrumbs([{ label: 'Équipe' }]), [platform]);

	return (
		<>
			<h2 className={styles.title}>Équipe</h2>
			<ResourceBoundary resource={members}>
				{({ users, total }) => (
					<>
						<ul className="team:grid team:gap-2">
							{users.map((member) => (
								<li key={member.id}>
									<Link to={`/${member.id}`}>{memberName(member)}</Link>
								</li>
							))}
						</ul>
						<div className="team:flex team:gap-2">
							{page > 1 && (
								<Button asChild variant="outline">
									<Link to={`/?page=${page - 1}`}>Page précédente</Link>
								</Button>
							)}
							{page * PAGE_SIZE < total && (
								<Button asChild variant="outline">
									<Link to={`/?page=${page + 1}`}>Page suivante</Link>
								</Button>
							)}
						</div>
					</>
				)}
			</ResourceBoundary>
		</>
	);
};

export default TeamListPage;
