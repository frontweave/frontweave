const POLL_INTERVAL_MS = 300;
const PROBE_TIMEOUT_MS = 1000;

const answers = async (url: string): Promise<boolean> => {
	try {
		const response = await fetch(url, { signal: AbortSignal.timeout(PROBE_TIMEOUT_MS) });
		await response.body?.cancel();
		return true;
	} catch {
		return false;
	}
};

const pause = (ms: number, signal: AbortSignal): Promise<void> =>
	new Promise<void>((resolve) => {
		const timer = setTimeout(() => resolve(), ms);
		signal.addEventListener(
			'abort',
			() => {
				clearTimeout(timer);
				resolve();
			},
			{ once: true },
		);
	});

export const waitUntilAnswering = async (
	urls: readonly string[],
	timeoutMs: number,
	signal: AbortSignal,
): Promise<boolean> => {
	const deadline = Date.now() + timeoutMs;
	while (!signal.aborted && Date.now() < deadline) {
		const results = await Promise.all(urls.map((url) => answers(url)));
		if (results.every(Boolean)) {
			return true;
		}
		await pause(POLL_INTERVAL_MS, signal);
	}
	return false;
};
