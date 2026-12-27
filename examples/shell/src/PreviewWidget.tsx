import type { Platform } from '@demo/platform';
import { RemoteWidget } from 'frontweave/react';
import type { Navigator } from 'frontweave/router';
import { remotes } from './remotes';

export type PreviewName = 'stock' | 'orders' | 'team';

type PreviewWidgetProps = {
	preview: PreviewName;
	navigator: Navigator;
	platform: Platform;
	onPopupOpenChange(open: boolean): void;
};

const PreviewWidget = ({ preview, navigator, platform, onPopupOpenChange }: PreviewWidgetProps) => {
	switch (preview) {
		case 'stock':
			return (
				<RemoteWidget
					key="stock"
					remotes={remotes}
					remote="stock"
					module="App"
					navigator={navigator}
					platform={platform}
					onPopupOpenChange={onPopupOpenChange}
				/>
			);
		case 'orders':
			return (
				<RemoteWidget
					key="orders"
					remotes={remotes}
					remote="orders"
					module="App"
					initialPath="/1"
					navigator={navigator}
					platform={platform}
					onPopupOpenChange={onPopupOpenChange}
				/>
			);
		case 'team':
			return (
				<RemoteWidget
					key="team"
					remotes={remotes}
					remote="team"
					module="App"
					initialPath="/3/edit"
					navigator={navigator}
					platform={platform}
					onPopupOpenChange={onPopupOpenChange}
				/>
			);
	}
};

export default PreviewWidget;
