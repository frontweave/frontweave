import { useCallback, useEffect } from 'react';
import { useOutletContext } from 'react-router';
import { fetchUserCarts, type Member } from '@demo/platform';
import ResourceBoundary from './ResourceBoundary';
import { memberBreadcrumbs } from './memberBreadcrumbs';
import { useTeam } from './TeamContext';
import { useResource } from './useResource';

const MemberOrdersPage = () => {
	const member = useOutletContext<Member>();
	const { platform, navigator } = useTeam();
	const load = useCallback(
		(signal: AbortSignal) => fetchUserCarts(platform.session, member.id, signal),
		[platform.session, member.id],
	);
	const resource = useResource(String(member.id), load);

	useEffect(
		() => platform.setBreadcrumbs(memberBreadcrumbs(navigator, member, { label: 'Commandes' })),
		[platform, navigator, member],
	);

	return (
		<ResourceBoundary resource={resource}>
			{({ carts }) =>
				carts.length === 0 ? (
					<p>Aucune commande</p>
				) : (
					<ul>
						{carts.map((cart) => (
							<li key={cart.id}>
								<a href={`/orders/${cart.id}`}>{`Commande ${cart.id}`}</a>
							</li>
						))}
					</ul>
				)
			}
		</ResourceBoundary>
	);
};

export default MemberOrdersPage;
