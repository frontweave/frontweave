const ID_PATTERN = /^\d+$/;

export const toRouteId = (value: unknown): string | undefined =>
	typeof value === 'string' && ID_PATTERN.test(value) ? value : undefined;

export const toPageNumber = (value: unknown): number => {
	const page = Number(toRouteId(value));
	return page >= 1 ? page : 1;
};
