import type { Platform } from '@demo/platform';
import { RemoteWidget } from 'mfe-flow/react';
import type { Navigator } from 'mfe-flow/router';
import { remotes } from './remotes';

export type PreviewName = 'stock' | 'orders';

type PreviewWidgetProps = { preview: PreviewName; navigator: Navigator; platform: Platform };

const PreviewWidget = ({ preview, navigator, platform }: PreviewWidgetProps) =>
	preview === 'stock' ? (
		<RemoteWidget key="stock" remotes={remotes} remote="stock" module="App" navigator={navigator} platform={platform} />
	) : (
		<RemoteWidget
			key="orders"
			remotes={remotes}
			remote="orders"
			module="App"
			initialPath="/1"
			navigator={navigator}
			platform={platform}
		/>
	);

export default PreviewWidget;
