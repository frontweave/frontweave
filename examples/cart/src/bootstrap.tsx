import { createRoot } from 'react-dom/client';
import { SessionProvider } from '@demo/session';
import CartSummary from './CartSummary';

const container = document.getElementById('root');
if (container === null) {
	throw new Error('Missing #root element');
}

createRoot(container).render(
	<SessionProvider userName="Autonome">
		<CartSummary />
	</SessionProvider>,
);
