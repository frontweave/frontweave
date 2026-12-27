import { useSession } from '@demo/session';

const CartSummary = () => {
	const { userName } = useSession();

	return (
		<section>
			<h2>Panier</h2>
			<p data-testid="cart-release">{import.meta.env.VITE_RELEASE ?? 'dev'}</p>
			<p data-testid="cart-user">{userName}</p>
		</section>
	);
};

export default CartSummary;
