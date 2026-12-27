declare module 'virtual:frontweave/remotes' {
	import type { RemoteName } from 'frontweave';
	const remotes: Record<string, { url: string }>;
	export default remotes;
	export const remoteList: readonly { name: RemoteName; title: string }[];
}
