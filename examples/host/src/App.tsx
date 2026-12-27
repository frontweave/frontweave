import { useState, type ComponentType } from 'react';
import { SessionProvider } from '@demo/session';
import { lazyRemote } from 'frontweave/react';
import { remotes } from './remotes';

type Page = 'catalog' | 'details' | 'cart';

const loading = <p>Chargement...</p>;

const pages: Record<Page, ComponentType<object>> = {
	catalog: lazyRemote(remotes, 'catalog', 'ProductList', { loading }),
	details: lazyRemote(remotes, 'catalog', 'ProductDetails', { loading }),
	cart: lazyRemote(remotes, 'cart', 'CartSummary', { loading }),
};

const App = () => {
	const [userName, setUserName] = useState('Antsa');
	const [page, setPage] = useState<Page | null>(null);
	const ActivePage = page === null ? null : pages[page];

	return (
		<SessionProvider userName={userName}>
			<h1>frontweave</h1>
			<label htmlFor="user-name">Utilisateur</label>
			<input id="user-name" value={userName} onChange={(event) => setUserName(event.target.value)} />
			<nav>
				<button type="button" onClick={() => setPage('catalog')}>
					Catalogue
				</button>
				<button type="button" onClick={() => setPage('details')}>
					Détail produit
				</button>
				<button type="button" onClick={() => setPage('cart')}>
					Panier
				</button>
			</nav>
			<main>{ActivePage === null ? <p>Bienvenue dans la démo frontweave.</p> : <ActivePage />}</main>
		</SessionProvider>
	);
};

export default App;
