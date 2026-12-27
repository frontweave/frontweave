import { useState } from 'react';
import { Provider } from 'react-redux';
import { Route, Routes } from 'react-router';
import { Portal } from 'radix-ui';
import { useNavigator, usePlatform, usePortalContainer, useStore } from 'frontweave/react';
import { NavigatorRouter } from 'frontweave/react-router';
import { createTeamStore } from './createTeamStore';
import MemberEditRoute from './MemberEditRoute';
import MemberOrdersPage from './MemberOrdersPage';
import MemberProfilePage from './MemberProfilePage';
import NotFound from './NotFound';
import TeamDetailPage from './TeamDetailPage';
import TeamListPage from './TeamListPage';
import styles from './TeamApp.module.css';

const TeamApp = () => {
	const platform = usePlatform();
	const navigator = useNavigator();
	const [store] = useState(() => createTeamStore(platform));
	const [count, setCount] = useState(0);
	const sessionState = useStore(platform.session.state);
	const firstName = sessionState.status === 'authenticated' ? sessionState.user.firstName : '';

	return (
		<Portal.Provider container={usePortalContainer()}>
			<Provider store={store}>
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
			</Provider>
		</Portal.Provider>
	);
};

export default TeamApp;
