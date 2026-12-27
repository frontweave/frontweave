import { useEffect, useMemo, useRef } from 'react';
import { createMemoryNavigator } from '../router/createMemoryNavigator.js';
import { interceptWidgetLinks } from '../router/interceptWidgetLinks.js';
import type { Navigator } from '../router/types.js';
import { UntypedRemoteView, type UntypedRemoteViewProps } from './UntypedRemoteView.js';
import type { RemoteWidgetComponent, RemoteWidgetOptions } from './types.js';

type UntypedRemoteWidgetProps = RemoteWidgetOptions & Pick<UntypedRemoteViewProps, 'remote' | 'module' | 'props'>;

const WIDGET_BASE_PATH = '/';

const useWidgetLinks = (navigator: Navigator) => {
	const containerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const container = containerRef.current;
		if (container === null) {
			return;
		}
		return interceptWidgetLinks(navigator, container);
	}, [navigator]);

	return containerRef;
};

const UntypedRemoteWidget = ({ navigator, initialPath = '/', ...viewOptions }: UntypedRemoteWidgetProps) => {
	const widgetNavigator = useMemo(
		() => createMemoryNavigator({ root: navigator, initialPath }),
		[navigator, initialPath],
	);
	const containerRef = useWidgetLinks(widgetNavigator);

	return (
		<div ref={containerRef}>
			<UntypedRemoteView {...viewOptions} navigator={widgetNavigator} basePath={WIDGET_BASE_PATH} />
		</div>
	);
};

export const RemoteWidget: RemoteWidgetComponent = UntypedRemoteWidget;
