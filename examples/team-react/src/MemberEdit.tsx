import { useCallback } from 'react';
import { fetchMember, type Member } from '@demo/platform';
import MemberEditor from './MemberEditor';
import ResourceBoundary from './ResourceBoundary';
import { useTeam } from './TeamContext';
import { useResource } from './useResource';

type MemberEditProps = { id: string };

const MemberEdit = ({ id }: MemberEditProps) => {
	const { platform } = useTeam();
	const load = useCallback(
		(signal: AbortSignal): Promise<Member> => fetchMember(platform.session, id, signal),
		[platform.session, id],
	);
	const resource = useResource(id, load);

	return <ResourceBoundary resource={resource}>{(member) => <MemberEditor member={member} />}</ResourceBoundary>;
};

export default MemberEdit;
