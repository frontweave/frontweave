import { createRoot } from 'react-dom/client';
import { SessionProvider } from '@demo/session';
import ProductDetails from './ProductDetails';
import ProductList from './ProductList';

const container = document.getElementById('root');
if (container === null) {
	throw new Error('Missing #root element');
}

createRoot(container).render(
	<SessionProvider userName="Autonome">
		<ProductList />
		<ProductDetails />
	</SessionProvider>,
);
