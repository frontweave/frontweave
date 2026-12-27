type PathParts = { pathname: string; suffix: string };

const splitSuffix = (path: string): PathParts => {
	const index = path.search(/[?#]/);
	return index === -1 ? { pathname: path, suffix: '' } : { pathname: path.slice(0, index), suffix: path.slice(index) };
};

export const normalizeBase = (basePath: string): string => {
	const segments = basePath.split('/').filter((segment) => segment !== '');
	return segments.length === 0 ? '' : `/${segments.join('/')}`;
};

export const relativePath = (base: string, url: string): string | undefined => {
	if (base === '') {
		return url;
	}
	const { pathname, suffix } = splitSuffix(url);
	if (pathname === base) {
		return `/${suffix}`;
	}
	if (pathname.startsWith(`${base}/`)) {
		return `${pathname.slice(base.length)}${suffix}`;
	}
	return undefined;
};

export const joinPath = (base: string, path: string): string => {
	const { pathname, suffix } = splitSuffix(path);
	const joined = pathname === '/' ? base || '/' : `${base}${pathname}`;
	return `${joined}${suffix}`;
};

const PATH_ORIGIN = 'http://localhost';

export const pathnameOf = (path: string): string => new URL(path, PATH_ORIGIN).pathname;

export const leavesPathname = (current: string, next: string): boolean =>
	new URL(next, `${PATH_ORIGIN}${pathnameOf(current)}`).pathname !== pathnameOf(current);
