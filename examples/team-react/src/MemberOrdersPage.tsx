import { useEffect } from 'react';
import { useOutletContext } from 'react-router';
import type { Member } from '@demo/platform';
import { useNavigator, usePlatform } from 'frontweave/react';
import ResourceBoundary from './ResourceBoundary';
import { memberBreadcrumbs } from './memberBreadcrumbs';
import { useMemberCartsQuery } from './teamApi';

const MemberOrdersPage = () => {
	const member = useOutletContext<Member>();
	const platform = usePlatform();
	const navigator = useNavigator();
	const carts = useMemberCartsQuery(member.id);

	useEffect(
		() => platform.setBreadcrumbs(memberBreadcrumbs(navigator, member, { label: 'Commandes' })),
		[platform, navigator, member],
	);

	return (
		<ResourceBoundary resource={carts}>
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
