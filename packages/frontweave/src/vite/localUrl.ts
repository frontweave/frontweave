export const localUrlOf = (port: number | undefined): string | undefined =>
	port === undefined ? undefined : `http://localhost:${port}`;

export const previewPortOf = (url: string | undefined): number | undefined => {
	if (url === undefined) {
		return undefined;
	}
	const parsed = new URL(url);
	return parsed.hostname === 'localhost' && parsed.port !== '' ? Number(parsed.port) : undefined;
};
