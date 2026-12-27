import MemberEditor from './MemberEditor';
import ResourceBoundary from './ResourceBoundary';
import { useMemberQuery } from './teamApi';

type MemberEditProps = { id: string };

const MemberEdit = ({ id }: MemberEditProps) => {
	const member = useMemberQuery(id);

	return (
		<ResourceBoundary resource={member}>{(data) => <MemberEditor key={data.id} member={data} />}</ResourceBoundary>
	);
};

export default MemberEdit;
