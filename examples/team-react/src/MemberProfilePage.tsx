import { useEffect } from 'react';
import { useOutletContext } from 'react-router';
import type { Member } from '@demo/platform';
import { useNavigator, usePlatform } from 'frontweave/react';
import MemberQuickView from './MemberQuickView';
import { memberBreadcrumbs } from './memberBreadcrumbs';

const MemberProfilePage = () => {
	const member = useOutletContext<Member>();
	const platform = usePlatform();
	const navigator = useNavigator();

	useEffect(() => platform.setBreadcrumbs(memberBreadcrumbs(navigator, member)), [platform, navigator, member]);

	return (
		<div className="team:grid team:justify-items-start team:gap-4">
			<MemberQuickView member={member} />
			<dl className="team:grid team:grid-cols-[max-content_1fr] team:gap-x-4 team:gap-y-2">
				<dt className="team:text-muted-foreground">E-mail</dt>
				<dd>{member.email}</dd>
				<dt className="team:text-muted-foreground">Téléphone</dt>
				<dd>{member.phone}</dd>
				<dt className="team:text-muted-foreground">Poste</dt>
				<dd>{member.company.title}</dd>
				<dt className="team:text-muted-foreground">Service</dt>
				<dd>{member.company.department}</dd>
				<dt className="team:text-muted-foreground">Société</dt>
				<dd>{member.company.name}</dd>
			</dl>
		</div>
	);
};

export default MemberProfilePage;
