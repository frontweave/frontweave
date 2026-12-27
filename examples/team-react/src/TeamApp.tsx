import { useMemo, useState } from 'react';
import { Route, Routes } from 'react-router';
import type { PlatformProps } from '@demo/platform';
import { useStore } from 'mfe-flow/react';
import { NavigatorRouter } from 'mfe-flow/react-router';
import type { Navigator } from 'mfe-flow/router';
import MemberEditRoute from './MemberEditRoute';
import MemberOrdersPage from './MemberOrdersPage';
import MemberProfilePage from './MemberProfilePage';
import NotFound from './NotFound';
import TeamDetailPage from './TeamDetailPage';
import { TeamContext } from './TeamContext';
import TeamListPage from './TeamListPage';
import styles from './TeamApp.module.css';

type TeamAppProps = PlatformProps & { navigator: Navigator };

const TeamApp = ({ platform, navigator }: TeamAppProps) => {
	const [count, setCount] = useState(0);
	const sessionState = useStore(platform.session.state);
	const teamContext = useMemo(() => ({ platform, navigator }), [platform, navigator]);
	const firstName = sessionState.status === 'authenticated' ? sessionState.user.firstName : '';

	return (
		<TeamContext value={teamContext}>
			<NavigatorRouter navigator={navigator}>
				<section className={`ui-card ${styles.app}`} data-testid="team-app">
					<p>Framework : React</p>
					<p data-testid="team-user">{firstName}</p>
					<button type="button" className="ui-button" onClick={() => setCount((value) => value + 1)}>
						{`Compteur : ${count}`}
					</button>
					<Routes>
						<Route index element={<TeamListPage />} />
						<Route path=":id" element={<TeamDetailPage />}>
							<Route index element={<MemberProfilePage />} />
							<Route path="orders" element={<MemberOrdersPage />} />
						</Route>
						<Route path=":id/edit" element={<MemberEditRoute />} />
						<Route path="*" element={<NotFound />} />
					</Routes>
				</section>
			</NavigatorRouter>
		</TeamContext>
	);
};

export default TeamApp;
