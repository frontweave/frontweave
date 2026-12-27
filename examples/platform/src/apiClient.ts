import { HttpError } from './httpError';

export type ApiRequest = {
	method?: 'GET' | 'POST' | 'PUT';
	body?: unknown;
	token?: string;
	signal?: AbortSignal;
};

export type ApiClient = <T>(path: string, request?: ApiRequest) => Promise<T>;

const callGlobalFetch: typeof fetch = (input, init) => globalThis.fetch(input, init);

const toRequestInit = ({ method = 'GET', body, token, signal }: ApiRequest): RequestInit => {
	const headers: Record<string, string> = {};
	const init: RequestInit = { method, headers };
	if (token !== undefined) {
		headers['Authorization'] = `Bearer ${token}`;
	}
	if (body !== undefined) {
		headers['Content-Type'] = 'application/json';
		init.body = JSON.stringify(body);
	}
	if (signal !== undefined) {
		init.signal = signal;
	}
	return init;
};

export const createApiClient = (baseUrl: string, fetchImplementation: typeof fetch = callGlobalFetch): ApiClient => {
	return async <T>(path: string, request: ApiRequest = {}): Promise<T> => {
		const response = await fetchImplementation(`${baseUrl}${path}`, toRequestInit(request));
		if (!response.ok) {
			throw new HttpError(response.status);
		}
		return (await response.json()) as T;
	};
};
