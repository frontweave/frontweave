declare module 'virtual:mfe-flow/remotes' {
	import type { RemoteName } from 'mfe-flow';
	const remotes: Record<string, { url: string }>;
	export default remotes;
	export const remoteList: readonly { name: RemoteName; title: string }[];
}
