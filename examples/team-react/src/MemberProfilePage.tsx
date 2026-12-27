import { useEffect } from 'react';
import { useOutletContext } from 'react-router';
import type { Member } from '@demo/platform';
import { useNavigator, usePlatform } from 'mfe-flow/react';
import { memberBreadcrumbs } from './memberBreadcrumbs';

const MemberProfilePage = () => {
	const member = useOutletContext<Member>();
	const platform = usePlatform();
	const navigator = useNavigator();

	useEffect(() => platform.setBreadcrumbs(memberBreadcrumbs(navigator, member)), [platform, navigator, member]);

	return (
		<dl>
			<dt>E-mail</dt>
			<dd>{member.email}</dd>
			<dt>Téléphone</dt>
			<dd>{member.phone}</dd>
			<dt>Poste</dt>
			<dd>{member.company.title}</dd>
			<dt>Service</dt>
			<dd>{member.company.department}</dd>
			<dt>Société</dt>
			<dd>{member.company.name}</dd>
		</dl>
	);
};

export default MemberProfilePage;
