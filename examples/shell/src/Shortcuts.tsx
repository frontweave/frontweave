import { useNavigate } from 'react-router';
import { remoteEntries } from './remotes';

const Shortcuts = () => {
	const navigate = useNavigate();

	return (
		<nav aria-label="Raccourcis">
			{remoteEntries.map(({ name, label }) => (
				<button key={name} type="button" onClick={() => navigate(`/${name}/3`)}>
					{`${label} 3`}
				</button>
			))}
		</nav>
	);
};

export default Shortcuts;
