export const firstSegment = (path: string): string => {
	const [pathname = ''] = path.split(/[?#]/u);
	const [, segment = ''] = pathname.split('/');
	return segment;
};
