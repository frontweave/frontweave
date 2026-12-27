export class HttpError extends Error {
	readonly status: number;

	constructor(status: number) {
		super(`HTTP ${status}`);
		this.name = 'HttpError';
		this.status = status;
	}
}

export const isRefusal = (error: unknown): boolean =>
	error instanceof HttpError && error.status >= 400 && error.status < 500;

export const isUnauthorized = (error: unknown): boolean => error instanceof HttpError && error.status === 401;

export const isNotFound = (error: unknown): boolean =>
	typeof error === 'object' && error !== null && 'status' in error && error.status === 404;
