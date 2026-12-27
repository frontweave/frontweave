import type { Session, SessionController } from './types';

export const toSession = ({ state, hasAccess, request }: SessionController): Session => ({
	state,
	hasAccess,
	request,
});
