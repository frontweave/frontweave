import { useState } from 'react';
import { useSession } from '@demo/session';

const products = ['Casque audio', 'Clavier mécanique', 'Souris sans fil'];

const ProductList = () => {
	const { userName } = useSession();
	const [favorites, setFavorites] = useState(0);

	return (
		<section>
			<h2>Catalogue</h2>
			<ul>
				{products.map((product) => (
					<li key={product}>{product}</li>
				))}
			</ul>
			<p data-testid="catalog-list-release">{import.meta.env.VITE_RELEASE ?? 'dev'}</p>
			<p data-testid="catalog-user">{userName}</p>
			<button type="button" onClick={() => setFavorites((count) => count + 1)}>
				{`Favoris : ${favorites}`}
			</button>
		</section>
	);
};

export default ProductList;
