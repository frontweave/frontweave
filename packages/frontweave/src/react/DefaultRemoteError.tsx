import type { RemoteErrorProps } from './types.js';

export const DefaultRemoteError = ({ retry }: RemoteErrorProps) => (
	<div role="alert">
		<p>Module indisponible</p>
		<button type="button" onClick={retry}>
			Réessayer
		</button>
	</div>
);
