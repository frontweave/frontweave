import { useState } from 'react';
import type { Platform } from '@demo/platform';
import type { Navigator } from 'mfe-flow/router';
import PreviewWidget, { type PreviewName } from './PreviewWidget';

type HomePageProps = { navigator: Navigator; platform: Platform };

const HomePage = ({ navigator, platform }: HomePageProps) => {
	const [preview, setPreview] = useState<PreviewName | undefined>(undefined);

	return (
		<>
			<h2>Accueil</h2>
			<div className="ui-actions">
				<button type="button" className="ui-button" onClick={() => setPreview('stock')}>
					Aperçu du stock
				</button>
				<button type="button" className="ui-button" onClick={() => setPreview('orders')}>
					Aperçu de la commande 1
				</button>
			</div>
			{preview !== undefined && (
				<section className="ui-card" aria-label="Aperçu">
					<PreviewWidget preview={preview} navigator={navigator} platform={platform} />
					<button type="button" className="ui-button" onClick={() => setPreview(undefined)}>
						Fermer
					</button>
				</section>
			)}
		</>
	);
};

export default HomePage;
