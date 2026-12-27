export const resetUrl = (path = '/') => {
	history.replaceState(null, '', path);
};

export const currentUrl = () => `${location.pathname}${location.search}${location.hash}`;

export const nextPopState = () =>
	new Promise<void>((resolve) => {
		window.addEventListener('popstate', () => resolve(), { once: true });
	});

export const deferred = <Value = void>() => {
	let resolve: (value: Value) => void = () => undefined;
	let reject: (reason: unknown) => void = () => undefined;
	const promise = new Promise<Value>((onResolve, onReject) => {
		resolve = onResolve;
		reject = onReject;
	});
	return { promise, resolve, reject };
};

export const settle = () =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, 0);
	});
