import { LocationStrategy, type LocationChangeListener } from '@angular/common';
import { createExternalNavigator, type ExternalNavigator, type Navigator } from '../router/index.js';

const withQuery = (url: string, queryParams: string): string => {
	if (queryParams === '') {
		return url;
	}
	return queryParams.startsWith('?') ? `${url}${queryParams}` : `${url}?${queryParams}`;
};

const withoutHash = (path: string): string => {
	const hashIndex = path.indexOf('#');
	return hashIndex === -1 ? path : path.slice(0, hashIndex);
};

export class NavigatorLocationStrategy extends LocationStrategy {
	private readonly navigator: ExternalNavigator;
	private readonly removeListeners: (() => void)[] = [];

	constructor(navigator: Navigator) {
		super();
		this.navigator = createExternalNavigator(navigator);
	}

	override path(includeHash = false): string {
		const path = this.navigator.path;
		return includeHash ? path : withoutHash(path);
	}

	override prepareExternalUrl(internal: string): string {
		return this.navigator.createHref(internal);
	}

	override getState(): unknown {
		return this.navigator.state;
	}

	override pushState(state: unknown, _title: string, url: string, queryParams: string): void {
		this.navigator.push(withQuery(url, queryParams), state);
	}

	override replaceState(state: unknown, _title: string, url: string, queryParams: string): void {
		this.navigator.replace(withQuery(url, queryParams), state);
	}

	override forward(): void {
		this.historyGo(1);
	}

	override back(): void {
		this.historyGo(-1);
	}

	override historyGo(relativePosition = 0): void {
		this.navigator.go(relativePosition);
	}

	override onPopState(fn: LocationChangeListener): void {
		const removeListener = this.navigator.subscribe((update) => fn({ type: 'popstate', state: update.state }));
		this.removeListeners.push(removeListener);
	}

	override getBaseHref(): string {
		return '';
	}

	ngOnDestroy(): void {
		for (const removeListener of this.removeListeners) {
			removeListener();
		}
		this.removeListeners.length = 0;
	}
}
