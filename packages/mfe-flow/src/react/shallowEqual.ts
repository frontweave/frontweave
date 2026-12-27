export const shallowEqual = (left: object, right: object): boolean => {
	const leftEntries: [string, unknown][] = Object.entries(left);
	const rightEntries = new Map<string, unknown>(Object.entries(right));
	return (
		leftEntries.length === rightEntries.size &&
		leftEntries.every(([key, value]) => rightEntries.has(key) && Object.is(rightEntries.get(key), value))
	);
};
