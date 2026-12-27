export type TestPlatform = { readonly currency: string; notify(message: string): void };

export type NoProps = Record<never, never>;

export type TestRemotes = {
	orders: { App: NoProps };
	team: { App: { title?: string }; Card: { memberId: number; compact?: boolean } };
};

declare global {
	namespace MfeFlow {
		interface Register {
			platform: TestPlatform;
			remotes: TestRemotes;
		}
	}
}
