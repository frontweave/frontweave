import type { ReadableStore } from 'frontweave/store';
import type mfe from '../../../mfe.json';

export type Role = 'admin' | 'moderator' | 'user';

export type Permission = 'billing.read' | 'team.write';

export type SessionUser = { id: number; firstName: string; lastName: string; email: string; role: Role };

export type Organization = { name: string; department: string };

export type SessionState =
	| { status: 'loading' }
	| { status: 'anonymous' }
	| { status: 'authenticated'; user: SessionUser; organization: Organization; permissions: readonly Permission[] };

export type RequestOptions = { method?: 'GET' | 'PUT'; body?: unknown; signal?: AbortSignal };

export type Session = {
	state: ReadableStore<SessionState>;
	hasAccess(permission: Permission): boolean;
	request<T>(path: string, options?: RequestOptions): Promise<T>;
};

export type Credentials = { username: string; password: string };

export type SessionController = Session & {
	restore(): Promise<void>;
	login(credentials: Credentials): Promise<void>;
	logout(): void;
	dispose(): void;
};

export type Currency = 'USD' | 'EUR';

export type Breadcrumb = { label: string; href?: string };

export type Platform = {
	session: Session;
	currency: ReadableStore<Currency>;
	setBreadcrumbs(items: readonly Breadcrumb[]): void;
	notify(message: string): void;
};

export type NoProps = Record<string, never>;

type DemoRemotes = {
	[Name in keyof typeof mfe.remotes]: { App: NoProps };
};

declare global {
	namespace Frontweave {
		interface Register {
			platform: Platform;
			remotes: DemoRemotes;
		}
	}
}
