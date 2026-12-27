export const abortable = <T>(promise: Promise<T>, signal: AbortSignal | undefined): Promise<T> => {
	if (signal === undefined) {
		return promise;
	}
	return new Promise<T>((resolve, reject) => {
		const onAbort = (): void => {
			reject(signal.reason);
		};
		signal.addEventListener('abort', onAbort, { once: true });
		void promise.then(resolve, reject).finally(() => {
			signal.removeEventListener('abort', onAbort);
		});
		if (signal.aborted) {
			onAbort();
		}
	});
};
