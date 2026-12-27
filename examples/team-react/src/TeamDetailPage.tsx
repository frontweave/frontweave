import { useParams } from 'react-router';
import MemberLayout from './MemberLayout';
import NotFound from './NotFound';
import { isMemberId } from './member';

const TeamDetailPage = () => {
	const { id = '' } = useParams();

	return isMemberId(id) ? <MemberLayout id={id} /> : <NotFound />;
};

export default TeamDetailPage;
