import { useState } from 'react';
import { Route, Routes } from 'react-router';
import { NavigatorRouter } from 'mfe-flow/react-router';
import type { Navigator } from 'mfe-flow/router';
import TeamDetailPage from './TeamDetailPage';
import TeamListPage from './TeamListPage';
import styles from './TeamApp.module.css';

type TeamAppProps = { userName: string; navigator: Navigator };

const TeamApp = ({ userName, navigator }: TeamAppProps) => {
	const [count, setCount] = useState(0);

	return (
		<NavigatorRouter navigator={navigator}>
			<section className={styles.app} data-testid="team-app">
				<p>Framework : React</p>
				<p data-testid="team-user">{userName}</p>
				<button type="button" onClick={() => setCount((value) => value + 1)}>
					{`Compteur : ${count}`}
				</button>
				<Routes>
					<Route index element={<TeamListPage />} />
					<Route path=":id" element={<TeamDetailPage />} />
					<Route path="*" element={<h2>Introuvable</h2>} />
				</Routes>
			</section>
		</NavigatorRouter>
	);
};

export default TeamApp;
