import { Link, useParams, useSearchParams } from 'react-router';

const TeamDetailPage = () => {
	const { id = '' } = useParams();
	const [searchParams] = useSearchParams();
	const tab = searchParams.get('tab') ?? 'aucun';

	return (
		<>
			<h2>{`Équipe ${id}`}</h2>
			<p data-testid="team-tab">{tab}</p>
			<Link to={`/${id}?tab=historique`}>Historique</Link>
			<Link to="/">Retour à la liste</Link>
			<a href={`/orders/${id}`}>Voir dans le remote suivant</a>
		</>
	);
};

export default TeamDetailPage;
