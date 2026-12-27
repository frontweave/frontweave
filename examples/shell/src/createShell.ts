import {
	toSession,
	type Breadcrumb,
	type Currency,
	type Platform,
	type Session,
	type SessionController,
} from '@demo/platform';
import type { Navigator } from 'frontweave/router';
import { createStore, type ReadableStore, type Store } from 'frontweave/store';
import { toast } from 'sonner';
import { firstSegment } from './firstSegment';

export type BreadcrumbTrail = { segment: string; items: readonly Breadcrumb[] };

export type Shell = {
	controller: SessionController;
	session: Session;
	currency: Store<Currency>;
	breadcrumbs: ReadableStore<BreadcrumbTrail>;
	platform: Platform;
	widgetPlatform: Platform;
};

export const createShell = (controller: SessionController, navigator: Navigator): Shell => {
	const session = toSession(controller);
	const currency = createStore<Currency>('EUR');
	const breadcrumbs = createStore<BreadcrumbTrail>({ segment: '', items: [] });
	const notify = (message: string): void => {
		toast.success(message);
	};
	const platform: Platform = {
		session,
		currency,
		setBreadcrumbs: (items) => {
			breadcrumbs.set({ segment: firstSegment(navigator.path), items });
		},
		notify,
	};
	const widgetPlatform: Platform = {
		session,
		currency,
		setBreadcrumbs: () => undefined,
		notify,
	};

	return { controller, session, currency, breadcrumbs, platform, widgetPlatform };
};
