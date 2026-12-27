import { useParams } from 'react-router';
import MemberEdit from './MemberEdit';
import NotFound from './NotFound';
import styles from './TeamApp.module.css';
import { isMemberId } from './member';
import { useTeam } from './TeamContext';

const MemberEditRoute = () => {
	const { id = '' } = useParams();
	const { platform } = useTeam();

	if (!isMemberId(id)) {
		return <NotFound />;
	}
	if (!platform.session.hasAccess('team.write')) {
		return <h2 className={styles.title}>Accès refusé</h2>;
	}
	return <MemberEdit id={id} />;
};

export default MemberEditRoute;
