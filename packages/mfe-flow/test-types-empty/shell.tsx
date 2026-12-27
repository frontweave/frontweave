import type { RemoteName } from 'mfe-flow';
import { RemoteAppView } from 'mfe-flow/react';
import type { Navigator } from 'mfe-flow/router';
import type { Remotes } from 'mfe-flow/runtime';
import type mfe from './mfe.json' with { type: 'json' };

type NoProps = Record<string, never>;

type Platform = { theme: 'light' | 'dark' };

type WorkspaceRemotes = { [Name in keyof typeof mfe.remotes]: { App: NoProps } };

declare global {
	namespace MfeFlow {
		interface Register {
			platform: Platform;
			remotes: WorkspaceRemotes;
		}
	}
}

declare const navigator: Navigator;
declare const remotes: Remotes;
declare const platform: Platform;
declare const remoteList: readonly { name: RemoteName; title: string }[];

export const routes = remoteList.map(({ name }) => (
	<RemoteAppView
		key={name}
		remotes={remotes}
		remote={name}
		module='App'
		navigator={navigator}
		basePath={`/${name}`}
		platform={platform}
		loading={<p>Loading</p>}
	/>
));
