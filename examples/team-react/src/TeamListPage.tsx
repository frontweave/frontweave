import { Link } from 'react-router';

const items = [1, 2, 3];

const TeamListPage = () => (
	<>
		<h2>Équipe</h2>
		<ul>
			{items.map((id) => (
				<li key={id}>
					<Link to={`/${id}`}>{`Élément ${id}`}</Link>
				</li>
			))}
		</ul>
	</>
);

export default TeamListPage;
